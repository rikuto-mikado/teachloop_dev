from __future__ import annotations

import asyncio
from typing import Any

import pytest
from channels.testing import WebsocketCommunicator

from classroom import consumers
from classroom.protocol import CLOSE_HELLO_TIMEOUT, CLOSE_RATE_LIMITED
from classroom.store import Room, store
from config.asgi import application

pytestmark = pytest.mark.asyncio

ORIGIN = (b"origin", b"http://localhost:5173")


def connect(code: str) -> WebsocketCommunicator:
    return WebsocketCommunicator(application, f"/ws/rooms/{code}/", headers=[ORIGIN])


# Newest state view seen per communicator (state may arrive before the ack we wait for).
_last_view: dict[int, dict[str, Any]] = {}


async def recv(comm: WebsocketCommunicator, wait: float = 2) -> dict[str, Any]:
    msg: dict[str, Any] = await comm.receive_json_from(timeout=wait)
    if msg["type"] == "state":
        _last_view[id(comm)] = msg["view"]
    return msg


async def recv_until(comm: WebsocketCommunicator, msg_type: str, wait: float = 2) -> dict[str, Any]:
    while True:
        msg = await recv(comm, wait)
        if msg["type"] == msg_type:
            return msg


async def host(room: Room) -> WebsocketCommunicator:
    comm = connect(room.code)
    connected, _ = await comm.connect()
    assert connected
    await comm.send_json_to({"type": "hello", "role": "host", "hostToken": room.host_token})
    assert (await recv_until(comm, "welcome"))["role"] == "host"
    await recv_until(comm, "state")
    return comm


async def student(room: Room, sid: str, name: str = "はな") -> WebsocketCommunicator:
    comm = connect(room.code)
    connected, _ = await comm.connect()
    assert connected
    await comm.send_json_to({"type": "hello", "role": "student", "studentId": sid, "name": name})
    await recv_until(comm, "welcome")
    await recv_until(comm, "state")
    return comm


async def latest_state(comm: WebsocketCommunicator, settle: float = 0.15) -> dict[str, Any]:
    """Drain messages until quiet; return the newest state view."""
    while not await comm.receive_nothing(timeout=settle):
        await recv(comm)
    return _last_view[id(comm)]


async def test_rejects_foreign_origin() -> None:
    room = store.create()
    comm = WebsocketCommunicator(
        application, f"/ws/rooms/{room.code}/", headers=[(b"origin", b"https://evil.example")]
    )
    connected, _ = await comm.connect()
    assert not connected


async def test_hello_timeout(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(consumers, "HELLO_TIMEOUT_SECONDS", 0.05)
    room = store.create()
    comm = connect(room.code)
    await comm.connect()
    output = await comm.receive_output(timeout=1)
    assert output == {"type": "websocket.close", "code": CLOSE_HELLO_TIMEOUT}


async def test_websocket_hello_counts_towards_code_enumeration_limit() -> None:
    room = store.create()
    for _ in range(60):
        comm = connect("999999")
        await comm.connect()
        await comm.send_json_to({"type": "hello", "role": "student", "studentId": "probe1234"})
        assert (await comm.receive_json_from())["code"] == "ROOM_NOT_FOUND"
        await comm.disconnect()
    # Out of tokens: even a live room code is refused, so probing reveals nothing.
    comm = connect(room.code)
    await comm.connect()
    await comm.send_json_to({"type": "hello", "role": "student", "studentId": "probe1234"})
    assert (await comm.receive_json_from())["code"] == "RATE_LIMITED"
    assert await comm.receive_output(timeout=1) == {
        "type": "websocket.close",
        "code": CLOSE_RATE_LIMITED,
    }


async def test_unknown_room_and_bad_token() -> None:
    comm = connect("999999")
    await comm.connect()
    await comm.send_json_to({"type": "hello", "role": "host", "hostToken": "x" * 43})
    assert (await comm.receive_json_from())["code"] == "ROOM_NOT_FOUND"

    room = store.create()
    comm = connect(room.code)
    await comm.connect()
    await comm.send_json_to({"type": "hello", "role": "host", "hostToken": "x" * 43})
    assert (await comm.receive_json_from())["code"] == "UNAUTHORIZED"


async def test_student_cannot_send_host_actions() -> None:
    room = store.create()
    s = await student(room, "student_a")
    await s.send_json_to({"type": "host.start", "reqId": "r1"})
    err = await recv_until(s, "error")
    assert err["reqId"] == "r1"
    assert room.status == "WAITING"
    await s.disconnect()


async def test_lesson_round_trip_and_no_answer_leakage() -> None:
    room = store.create()
    h = await host(room)
    a = await student(room, "student_a", "あきら")
    b = await student(room, "student_b", "ぼたん")

    view = await latest_state(h)
    assert [p["name"] for p in view["participants"]] == ["あきら", "ぼたん"]
    assert all(p["online"] for p in view["participants"])
    assert "student_a" not in str(view)  # studentIds never reach the host

    await h.send_json_to({"type": "host.start", "title": "  ", "reqId": "empty"})
    err = await recv_until(h, "error")
    assert (err["reqId"], err["code"]) == ("empty", "INVALID_INPUT")
    assert err["message"] == "問題名を入力してください。"
    await h.send_json_to({"type": "host.start", "title": "一次関数", "reqId": "s"})
    assert (await recv_until(h, "ack"))["reqId"] == "s"

    await a.send_json_to({"type": "student.answer", "choice": "ok", "reqId": "1"})
    await recv_until(a, "ack")
    await b.send_json_to({"type": "student.answer", "choice": "help", "reqId": "2"})
    await recv_until(b, "ack")

    b_view = await latest_state(b)
    assert b_view["myAnswer"] == "help"
    assert b_view["totalAnswered"] == 2
    assert "okNames" not in b_view
    assert "あきら" not in str(b_view)

    h_view = await latest_state(h)
    assert h_view["okNames"] == ["あきら"]
    assert h_view["helpNames"] == ["ぼたん"]

    await h.send_json_to({"type": "host.match", "reqId": "m"})
    await recv_until(h, "ack")
    a_view = await latest_state(a)
    assert a_view["matchInfo"]["myRole"] == "teach"
    assert a_view["matchInfo"]["partners"] == [
        {"name": "ぼたん", "role": "learn", "checked": False}
    ]

    # 教え合い完了 is unanimous: one check-off shows as 1/2, the second finishes the group.
    await b.send_json_to({"type": "student.group_done", "checked": "yes", "reqId": "bad"})
    assert (await recv_until(b, "error"))["code"] == "INVALID_INPUT"
    await b.send_json_to({"type": "student.group_done", "checked": True, "reqId": "d"})
    await recv_until(b, "ack")
    h_view = await latest_state(h)
    assert h_view["doneGroups"] == 0
    assert (h_view["groups"][0]["checkedCount"], h_view["groups"][0]["memberCount"]) == (1, 2)
    a_info = (await latest_state(a))["matchInfo"]
    assert (a_info["done"], a_info["myChecked"], a_info["checkedCount"]) == (False, False, 1)
    assert a_info["partners"][0]["checked"] is True
    # An older client sends no flag: still a check-off.
    await a.send_json_to({"type": "student.group_done", "reqId": "d2"})
    await recv_until(a, "ack")
    h_view = await latest_state(h)
    assert h_view["doneGroups"] == 1

    await h.send_json_to({"type": "host.end", "reqId": "e"})
    await recv_until(h, "ack")
    h_view = await latest_state(h)
    assert h_view["status"] == "ENDED"
    assert h_view["summary"]["rounds"][0]["doneCount"] == 1

    for comm in (h, a, b):
        await comm.disconnect()


async def test_presence_tracks_disconnects() -> None:
    room = store.create()
    h = await host(room)
    a = await student(room, "student_a")
    await a.disconnect()
    view = await latest_state(h)
    assert view["participants"][0]["online"] is False
    await h.disconnect()


async def test_lock_and_capacity_over_websocket() -> None:
    room = store.create()
    h = await host(room)
    await h.send_json_to({"type": "host.set_lock", "locked": True, "reqId": "l"})
    await recv_until(h, "ack")

    comm = connect(room.code)
    await comm.connect()
    await comm.send_json_to(
        {"type": "hello", "role": "student", "studentId": "newcomer", "name": "x"}
    )
    assert (await comm.receive_json_from())["code"] == "ROOM_LOCKED"
    await h.disconnect()


async def test_close_room_notifies_everyone() -> None:
    room = store.create()
    h = await host(room)
    a = await student(room, "student_a")
    await h.send_json_to({"type": "host.close_room", "reqId": "c"})
    await recv_until(a, "room_closed")
    await recv_until(h, "room_closed")
    assert store.get(room.code) is None


async def test_remove_participant_notifies_only_them() -> None:
    room = store.create()
    h = await host(room)
    a = await student(room, "student_a", "A")
    b = await student(room, "student_b", "B")
    view = await latest_state(h)
    target = next(p for p in view["participants"] if p["name"] == "A")
    await h.send_json_to(
        {"type": "host.remove_participant", "participantId": target["id"], "reqId": "r"}
    )
    await recv_until(a, "removed")
    view = await latest_state(h)
    assert [p["name"] for p in view["participants"]] == ["B"]
    b_view = await latest_state(b)
    assert b_view["isRegistered"] is True
    await h.disconnect()
    await b.disconnect()


async def test_fifty_concurrent_answers_stay_consistent() -> None:
    room = store.create()
    h = await host(room)
    students = [await student(room, f"student_{i:03d}", f"生徒{i}") for i in range(50)]
    await h.send_json_to({"type": "host.start", "title": "問題", "reqId": "s"})
    await recv_until(h, "ack")
    choices = ["ok", "unsure", "help"]
    await asyncio.gather(
        *(
            s.send_json_to({"type": "student.answer", "choice": choices[i % 3], "reqId": f"a{i}"})
            for i, s in enumerate(students)
        )
    )
    await asyncio.gather(*(recv_until(s, "ack", wait=5) for s in students))
    view = await latest_state(h, settle=0.3)
    assert view["totalAnswered"] == 50
    assert len(view["okNames"]) + len(view["unsureNames"]) + len(view["helpNames"]) == 50

    await h.send_json_to({"type": "host.match", "reqId": "m"})
    await recv_until(h, "ack")
    view = await latest_state(h, settle=0.3)
    assert sum(len(g["members"]) for g in view["groups"]) == 50
    for s in students:
        sv = await latest_state(s, settle=0.05)
        assert sv["matchInfo"] is not None
    for comm in (h, *students):
        await comm.disconnect()


async def test_ping_pong_and_rate_limit() -> None:
    room = store.create()
    a = await student(room, "student_a")
    await a.send_json_to({"type": "ping"})
    assert (await recv_until(a, "pong"))["type"] == "pong"
    for i in range(30):
        await a.send_json_to({"type": "student.rename", "name": f"n{i}", "reqId": f"x{i}"})
    codes = []
    while not await a.receive_nothing(timeout=0.2):
        msg = await a.receive_json_from()
        if msg["type"] == "error":
            codes.append(msg["code"])
    assert "RATE_LIMITED" in codes
    await a.disconnect()


async def test_group_chat_over_websocket() -> None:
    room = store.create()
    h = await host(room)
    a = await student(room, "student_a", "A")
    b = await student(room, "student_b", "B")
    c = await student(room, "student_c", "C")
    d = await student(room, "student_d", "D")
    await h.send_json_to({"type": "host.set_chat", "enabled": True, "reqId": "c"})
    await recv_until(h, "ack")
    await h.send_json_to({"type": "host.start", "title": "問題", "reqId": "s"})
    await recv_until(h, "ack")
    for comm, choice in ((a, "ok"), (b, "help"), (c, "ok"), (d, "help")):
        await comm.send_json_to({"type": "student.answer", "choice": choice, "reqId": "x"})
        await recv_until(comm, "ack")
    await h.send_json_to({"type": "host.match", "reqId": "m"})
    await recv_until(h, "ack")

    a_view = await latest_state(a)
    mate_name = a_view["matchInfo"]["partners"][0]["name"]
    comms = {"A": a, "B": b, "C": c, "D": d}
    mate = comms[mate_name]
    outsiders = [comm for name, comm in comms.items() if name not in ("A", mate_name)]
    for comm in (mate, *outsiders):
        await latest_state(comm)

    await a.send_json_to({"type": "student.chat_send", "text": "どこがわからない？", "reqId": "t"})
    await recv_until(a, "ack")
    mate_view = await latest_state(mate)
    assert mate_view["matchInfo"]["chat"][0]["text"] == "どこがわからない？"
    # Students in other groups get no push at all for this message.
    for comm in outsiders:
        assert await comm.receive_nothing(timeout=0.15)

    # The host sees counts, and the messages only for the watched group.
    h_view = await latest_state(h)
    group_no = a_view["matchInfo"]["groupNo"]
    assert h_view["groups"][group_no - 1]["messageCount"] == 1
    assert h_view["watchedChat"] is None
    await h.send_json_to({"type": "host.watch_chat", "groupNo": group_no, "reqId": "w"})
    await recv_until(h, "ack")
    h_view = await latest_state(h)
    assert h_view["watchedChat"]["messages"][0]["text"] == "どこがわからない？"

    # Burst protection.
    codes = []
    for i in range(8):
        await a.send_json_to({"type": "student.chat_send", "text": f"spam{i}", "reqId": f"s{i}"})
    while not await a.receive_nothing(timeout=0.2):
        msg = await a.receive_json_from()
        if msg["type"] == "error":
            codes.append(msg["code"])
    assert "RATE_LIMITED" in codes

    for comm in (h, a, b, c, d):
        await comm.disconnect()


async def test_hub_forgets_connections_after_disconnect() -> None:
    from classroom.hub import hub

    room = store.create()
    h = await host(room)
    a = await student(room, "student_a")
    assert hub.count(room.code) == 2
    await a.disconnect()
    await h.disconnect()
    assert hub.count(room.code) == 0


async def test_plan_stays_with_the_host_and_timer_reaches_students() -> None:
    room = store.create()
    teacher = await host(room)
    kid = await student(room, "student_plan_1", "はな")
    other = await student(room, "student_plan_2", "そら")
    await latest_state(teacher)
    await latest_state(kid)

    items = [{"id": "q1", "title": "一次関数"}, {"id": "q2", "title": "二次関数"}]
    await teacher.send_json_to({"type": "host.set_plan", "items": items, "reqId": "p"})
    await recv_until(teacher, "ack")
    assert [p["title"] for p in (await latest_state(teacher))["plan"]] == ["一次関数", "二次関数"]
    assert await kid.receive_nothing(timeout=0.15), "plan edits never reach students"

    await teacher.send_json_to(
        {"type": "host.start", "title": "一次関数", "planItemId": "q1", "reqId": "s"}
    )
    await recv_until(teacher, "ack")
    for comm, choice in ((kid, "ok"), (other, "help")):
        await comm.send_json_to({"type": "student.answer", "choice": choice, "reqId": "a"})
        await recv_until(comm, "ack")
    await teacher.send_json_to({"type": "host.match", "reqId": "m"})
    await recv_until(teacher, "ack")
    await teacher.send_json_to({"type": "host.timer_start", "seconds": 120, "reqId": "t"})
    await recv_until(teacher, "ack")

    view = await latest_state(teacher)
    assert view["plan"][0]["usedInRound"] == 1
    assert view["timer"]["durationSec"] == 120
    assert (await latest_state(kid))["timer"] == view["timer"]

    await teacher.send_json_to({"type": "host.timer_extend", "seconds": 9999, "reqId": "x"})
    assert (await recv_until(teacher, "error"))["code"] == "INVALID_INPUT"
    for comm in (teacher, kid, other):
        await comm.disconnect()


async def test_help_call_and_recheck_reach_only_who_needs_them() -> None:
    room = store.create()
    h = await host(room)
    a = await student(room, "student_a", "A")
    b = await student(room, "student_b", "B")
    c = await student(room, "student_c", "C")
    d = await student(room, "student_d", "D")
    await h.send_json_to({"type": "host.set_recheck", "enabled": True, "reqId": "r"})
    await recv_until(h, "ack")
    assert (await latest_state(a))["recheckEnabled"] is True
    await h.send_json_to({"type": "host.set_avoid_repeat", "enabled": True, "reqId": "v"})
    await recv_until(h, "ack")
    assert (await latest_state(h))["avoidRepeat"] is True
    assert await a.receive_nothing(timeout=0.15), "avoidRepeat is host-only"

    await h.send_json_to({"type": "host.start", "title": "問題", "reqId": "s"})
    await recv_until(h, "ack")
    for comm, choice in ((a, "ok"), (b, "help"), (c, "ok"), (d, "help")):
        await comm.send_json_to({"type": "student.answer", "choice": choice, "reqId": "x"})
        await recv_until(comm, "ack")
    await h.send_json_to({"type": "host.match", "reqId": "m"})
    await recv_until(h, "ack")

    a_view = await latest_state(a)
    mate_name = a_view["matchInfo"]["partners"][0]["name"]
    comms = {"A": a, "B": b, "C": c, "D": d}
    mate = comms[mate_name]
    outsiders = [comm for name, comm in comms.items() if name not in ("A", mate_name)]
    for comm in (mate, *outsiders):
        await latest_state(comm)
    await latest_state(h)

    # 先生をよぶ: the group and the host are told; other groups get no push.
    await a.send_json_to({"type": "student.help_call", "active": True, "reqId": "c"})
    await recv_until(a, "ack")
    assert (await latest_state(mate))["matchInfo"]["helpCalledAt"] is not None
    for comm in outsiders:
        assert await comm.receive_nothing(timeout=0.15)
    group_no = a_view["matchInfo"]["groupNo"]
    assert (await latest_state(h))["groups"][group_no - 1]["helpCalledAt"] is not None
    await h.send_json_to({"type": "host.help_resolve", "groupNo": group_no, "reqId": "z"})
    await recv_until(h, "ack")
    assert (await latest_state(a))["matchInfo"]["helpCalledAt"] is None

    # Tapping it again and again is throttled.
    codes = []
    for i in range(8):
        active = i % 2 == 0
        await a.send_json_to({"type": "student.help_call", "active": active, "reqId": f"h{i}"})
    while not await a.receive_nothing(timeout=0.2):
        msg = await a.receive_json_from()
        if msg["type"] == "error":
            codes.append(msg["code"])
    assert "RATE_LIMITED" in codes

    # もう一回チェック: only the student and the host see it (once the whole group is done).
    for comm in (a, mate):
        await comm.send_json_to({"type": "student.group_done", "checked": True, "reqId": "g"})
        await recv_until(comm, "ack")
    await latest_state(mate)
    await a.send_json_to({"type": "student.recheck", "choice": "ok", "reqId": "k"})
    await recv_until(a, "ack")
    assert (await latest_state(a))["myRecheck"] == "ok"
    assert await mate.receive_nothing(timeout=0.15)
    members = (await latest_state(h))["groups"][group_no - 1]["members"]
    assert {m["name"]: m["recheck"] for m in members}["A"] == "ok"

    await a.send_json_to({"type": "student.recheck", "choice": "maybe", "reqId": "bad"})
    assert (await recv_until(a, "error"))["code"] == "INVALID_INPUT"
    for comm in (h, a, b, c, d):
        await comm.disconnect()


async def test_no_op_messages_push_nothing_to_others() -> None:
    """A repeated answer or cancelling a call that is not open changes nothing, so no other
    connection is woken (otherwise one client could make the server rebuild every view)."""
    room = store.create()
    h = await host(room)
    a = await student(room, "student_a", "A")
    b = await student(room, "student_b", "B")
    await h.send_json_to({"type": "host.start", "title": "問題", "reqId": "s"})
    await recv_until(h, "ack")
    for comm in (a, b):
        await comm.send_json_to({"type": "student.answer", "choice": "ok", "reqId": "x"})
        await recv_until(comm, "ack")
    for comm in (h, a, b):
        await latest_state(comm)
    rev = room.rev
    for i in range(5):
        await a.send_json_to({"type": "student.answer", "choice": "ok", "reqId": f"r{i}"})
        await recv_until(a, "ack")
    assert room.rev == rev
    assert await b.receive_nothing(timeout=0.2)
    assert await h.receive_nothing(timeout=0.2)
    for comm in (h, a, b):
        await comm.disconnect()


async def test_matching_is_throttled_per_room() -> None:
    room = store.create()
    h = await host(room)
    a = await student(room, "student_a", "A")
    b = await student(room, "student_b", "B")
    await h.send_json_to({"type": "host.start", "title": "問題", "reqId": "s"})
    await recv_until(h, "ack")
    for comm, choice in ((a, "ok"), (b, "help")):
        await comm.send_json_to({"type": "student.answer", "choice": choice, "reqId": "x"})
        await recv_until(comm, "ack")
    codes = []
    for i in range(6):
        await h.send_json_to({"type": "host.match", "reqId": f"m{i}"})
        while True:
            msg = await recv(h)
            if msg["type"] in ("ack", "error") and msg.get("reqId") == f"m{i}":
                codes.append(msg.get("code", "ack"))
                break
    assert codes[:4] == ["ack"] * 4
    assert "RATE_LIMITED" in codes[4:]
    for comm in (h, a, b):
        await comm.disconnect()


async def test_group_check_offs_reach_only_the_group_and_are_throttled() -> None:
    room = store.create()
    h = await host(room)
    a = await student(room, "student_a", "A")
    b = await student(room, "student_b", "B")
    c = await student(room, "student_c", "C")
    d = await student(room, "student_d", "D")
    await h.send_json_to({"type": "host.start", "title": "問題", "reqId": "s"})
    await recv_until(h, "ack")
    for comm, choice in ((a, "ok"), (b, "help"), (c, "ok"), (d, "help")):
        await comm.send_json_to({"type": "student.answer", "choice": choice, "reqId": "x"})
        await recv_until(comm, "ack")
    await h.send_json_to({"type": "host.match", "reqId": "m"})
    await recv_until(h, "ack")
    comms = {"A": a, "B": b, "C": c, "D": d}
    mate_name = (await latest_state(a))["matchInfo"]["partners"][0]["name"]
    mate = comms[mate_name]
    outsiders = [comm for name, comm in comms.items() if name not in ("A", mate_name)]
    for comm in (mate, *outsiders, h):
        await latest_state(comm)

    # A partial check-off: the partner and the host see it, other groups get no push.
    await a.send_json_to({"type": "student.group_done", "checked": True, "reqId": "c"})
    await recv_until(a, "ack")
    assert (await latest_state(mate))["matchInfo"]["checkedCount"] == 1
    for comm in outsiders:
        assert await comm.receive_nothing(timeout=0.15)
    assert sum(g["checkedCount"] for g in (await latest_state(h))["groups"]) == 1

    # Undo / redo again and again is throttled.
    codes = []
    for i in range(10):
        checked = i % 2 == 1
        await a.send_json_to({"type": "student.group_done", "checked": checked, "reqId": f"t{i}"})
    while not await a.receive_nothing(timeout=0.2):
        msg = await a.receive_json_from()
        if msg["type"] == "error":
            codes.append(msg["code"])
    assert "RATE_LIMITED" in codes
    for comm in (h, a, b, c, d):
        await comm.disconnect()


async def test_help_call_switch_and_helper_squad_over_websocket() -> None:
    """先生をよぶ off refuses calls; おたすけ隊 offers run out on the server's own clock and
    move on, and simultaneous taps never make two requests or two helpers."""
    room = store.create()
    room.offer_seconds = 1  # keep the test quick
    h = await host(room)
    a = await student(room, "student_a", "A")
    b = await student(room, "student_b", "B")
    c = await student(room, "student_c", "C")
    d = await student(room, "student_d", "D")
    comms = {"A": a, "B": b, "C": c, "D": d}

    await h.send_json_to({"type": "host.set_help_call", "enabled": False, "reqId": "o"})
    await recv_until(h, "ack")
    assert (await latest_state(a))["helpCallEnabled"] is False
    await h.send_json_to({"type": "host.set_helper_squad", "enabled": "yes", "reqId": "bad"})
    assert (await recv_until(h, "error"))["code"] == "INVALID_INPUT"
    await h.send_json_to({"type": "host.set_helper_squad", "enabled": True, "reqId": "q"})
    await recv_until(h, "ack")

    await h.send_json_to({"type": "host.start", "title": "問題", "reqId": "s"})
    await recv_until(h, "ack")
    for comm, choice in ((a, "ok"), (b, "help"), (c, "ok"), (d, "help")):
        await comm.send_json_to({"type": "student.answer", "choice": choice, "reqId": "x"})
        await recv_until(comm, "ack")
    await h.send_json_to({"type": "host.match", "reqId": "m"})
    await recv_until(h, "ack")

    a_view = await latest_state(a)
    mate = comms[a_view["matchInfo"]["partners"][0]["name"]]
    askers = [comm for comm in comms.values() if comm not in (a, mate)]
    await a.send_json_to({"type": "student.help_call", "active": True, "reqId": "c"})
    assert (await recv_until(a, "error"))["code"] == "INVALID_STATE"

    # A's pair finishes; A joins the squad.
    for comm in (a, mate):
        await comm.send_json_to({"type": "student.group_done", "checked": True, "reqId": "g"})
        await recv_until(comm, "ack")
    await a.send_json_to({"type": "student.squad_join", "active": True, "reqId": "j"})
    await recv_until(a, "ack")
    asker_view = await latest_state(askers[0])
    assert asker_view["matchInfo"]["squadStandby"] == 1, "working groups see free helpers"

    # Both members of the other group ask at the same moment: one request, one offer.
    await asyncio.gather(
        *(
            comm.send_json_to({"type": "student.peer_call", "active": True, "reqId": "p"})
            for comm in askers
        )
    )
    for comm in askers:
        await recv_until(comm, "ack")
    squad = (await latest_state(a))["squad"]
    assert squad["status"] == "offered"
    target = squad["offer"]["groupNo"]
    groups = (await latest_state(h))["groups"]
    assert [g["peerHelp"]["status"] if g["peerHelp"] else None for g in groups].count(
        "searching"
    ) == 1

    # Nobody answers: the watcher expires it on time and everyone hears about it.
    await asyncio.sleep(1.3)
    squad = (await latest_state(a))["squad"]
    assert squad["status"] == "off"
    assert squad["missed"] is True
    assert (await latest_state(askers[0]))["matchInfo"]["peerHelp"]["status"] == "waiting"
    await a.send_json_to(
        {"type": "student.squad_respond", "groupNo": target, "accept": True, "reqId": "late"}
    )
    assert (await recv_until(a, "error"))["code"] == "INVALID_STATE"

    # Back on standby: the waiting group is offered again only to a helper who has not
    # passed on it — A let it run out, so the mate (who joins now) is asked instead.
    await mate.send_json_to({"type": "student.squad_join", "active": True, "reqId": "j2"})
    await recv_until(mate, "ack")
    squad = (await latest_state(mate))["squad"]
    assert squad["status"] == "offered"
    # Two accepts race: only the helper who was offered gets the group.
    await asyncio.gather(
        a.send_json_to(
            {"type": "student.squad_respond", "groupNo": target, "accept": True, "reqId": "r1"}
        ),
        mate.send_json_to(
            {"type": "student.squad_respond", "groupNo": target, "accept": True, "reqId": "r2"}
        ),
    )
    assert (await recv_until(a, "error"))["code"] == "INVALID_STATE"
    await recv_until(mate, "ack")
    visit = (await latest_state(mate))["squad"]["visit"]
    assert visit["groupNo"] == target
    helped = (await latest_state(askers[0]))["matchInfo"]["peerHelp"]
    assert helped["status"] == "helping"
    assert helped["helperName"] is not None

    # The visitor's chat reaches the group (and is marked as a helper's).
    await h.send_json_to({"type": "host.set_chat", "enabled": True, "reqId": "ch"})
    await recv_until(h, "ack")
    await mate.send_json_to(
        {"type": "student.chat_send", "text": "きたよ", "visit": True, "reqId": "t"}
    )
    await recv_until(mate, "ack")
    chat = (await latest_state(askers[1]))["matchInfo"]["chat"]
    assert chat[-1]["text"] == "きたよ"
    assert chat[-1]["fromHelper"] is True
    await mate.send_json_to({"type": "student.chat_send", "text": "x", "visit": 1, "reqId": "v"})
    assert (await recv_until(mate, "error"))["code"] == "INVALID_INPUT"

    # おたすけ完了: back on standby, counted.
    await mate.send_json_to({"type": "student.squad_finish", "reqId": "f"})
    await recv_until(mate, "ack")
    mate_view = await latest_state(mate)
    assert mate_view["squad"]["status"] == "standby"
    assert mate_view["helpedCount"] == 1
    assert (await latest_state(askers[0]))["matchInfo"]["peerHelp"] is None
    for comm in (h, a, b, c, d):
        await comm.disconnect()


async def test_malformed_frames_never_crash_the_connection() -> None:
    """Invalid JSON, binary, oversized or absurdly nested frames get an error back; the
    connection stays usable and the seat stays online (no ghost presence on a crash)."""
    room = store.create()
    comm = await student(room, "frames01")
    bad: list[dict[str, Any]] = [
        {"text_data": "{not json"},
        {"bytes_data": b"\x00\x01"},
        {"text_data": '"' + "x" * (consumers.MAX_INBOUND_CHARS + 1) + '"'},
        {"text_data": "[" * 5000 + "]" * 5000},
        {"text_data": "null"},
    ]
    for frame in bad:
        await comm.send_to(**frame)
        msg = await recv_until(comm, "error")
        assert msg["code"] == "INVALID_INPUT"
    assert room.participants["frames01"].online
    await comm.send_json_to({"type": "ping"})
    assert (await recv_until(comm, "pong"))["type"] == "pong"
    await comm.disconnect()
    assert not room.participants["frames01"].online
