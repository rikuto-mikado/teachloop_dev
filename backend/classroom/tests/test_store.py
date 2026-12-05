from __future__ import annotations

import random

import pytest

from classroom.protocol import MAX_PARTICIPANTS, ROOM_TTL_SECONDS, ErrorCode, Status
from classroom.snapshots import student_view, teacher_view
from classroom.store import DomainError, Room, RoomStore
from classroom.validators import clean_name


class Clock:
    def __init__(self) -> None:
        self.now = 1_000.0

    def __call__(self) -> float:
        return self.now


def make_room(clock: Clock | None = None) -> Room:
    return Room("123456", "t" * 43, clock=clock or Clock(), rng=random.Random(1))


def join(room: Room, n: int, connected: bool = True) -> list[str]:
    ids = []
    for i in range(n):
        sid = f"student_{len(room.participants) + 1:03d}"
        room.admit(sid, f"生徒{i}")
        if connected:
            room.connect(sid)
        ids.append(sid)
    return ids


def raises(code: ErrorCode) -> pytest.RaisesExc[DomainError]:
    return pytest.raises(DomainError, match=code.value)


def finish_group(room: Room, student_id: str) -> None:
    """教え合い完了 is unanimous: every member of the student's group checks off."""
    for sid in room.mates_of(student_id):
        room.group_done(sid)


def test_capacity_is_fifty() -> None:
    room = make_room()
    join(room, MAX_PARTICIPANTS)
    with raises(ErrorCode.ROOM_FULL):
        room.admit("late_comer", "遅刻")


def test_registered_student_rejoins_past_cap_and_lock() -> None:
    room = make_room()
    ids = join(room, MAX_PARTICIPANTS)
    room.set_lock(True)
    room.admit(ids[0], "新しい名前")
    assert room.participants[ids[0]].name == "新しい名前"


def test_lock_rejects_new_students() -> None:
    room = make_room()
    room.set_lock(True)
    with raises(ErrorCode.ROOM_LOCKED):
        room.admit("newcomer", "はな")
    room.set_lock(False)
    room.admit("newcomer", "はな")


def test_empty_name_rejected() -> None:
    room = make_room()
    with raises(ErrorCode.INVALID_INPUT):
        room.admit("abcd", "   \n ")


def test_name_cleaning() -> None:
    assert clean_name("  １２\t佐藤​はな  ") == "12 佐藤はな"
    assert len(clean_name("あ" * 50)) == 20


def test_host_token_check() -> None:
    room = make_room()
    assert room.check_host("t" * 43)
    assert not room.check_host("x" * 43)
    assert not room.check_host(None)


def test_full_lesson_flow_and_summary() -> None:
    room = make_room()
    a, b, c = join(room, 3)
    with raises(ErrorCode.INVALID_INPUT):
        room.start("  \n ")
    assert teacher_view(room)["status"] == Status.WAITING
    room.start("  一次関数  ")
    assert (room.status, room.title, room.round) == (Status.ANSWERING, "一次関数", 1)

    room.answer(a, "ok")
    room.answer(b, "help")
    room.answer(b, "unsure")  # upsert
    assert len(room.answers) == 2
    room.match()
    assert room.status == Status.MATCHED
    finish_group(room, a)
    assert all(mg.done for mg in room.groups)

    room.next_round("連立方程式")
    assert (room.round, room.title, room.status) == (2, "連立方程式", Status.ANSWERING)
    room.answer(c, "help")
    room.end()
    assert teacher_view(room)["status"] == Status.ENDED

    view = teacher_view(room)
    summary = view["summary"]
    assert summary is not None
    assert summary["totalJoined"] == 3
    assert summary["roundCount"] == 2
    first, second = summary["rounds"]
    assert first == {
        "round": 1,
        "title": "一次関数",
        "answered": 2,
        "ok": 1,
        "unsure": 1,
        "help": 0,
        "groupCount": 1,
        "doneCount": 1,
        "rechecked": 0,
        "couldImprove": 0,
        "improved": 0,
    }
    assert second["groupCount"] == 0
    assert second["help"] == 1


def test_invalid_transitions() -> None:
    room = make_room()
    with raises(ErrorCode.INVALID_STATE):
        room.match()
    with raises(ErrorCode.INVALID_STATE):
        room.next_round("問題")
    room.start("問題")
    with raises(ErrorCode.NO_ANSWERS):
        room.match()
    rev = room.rev
    room.start("ignored")  # no-op outside WAITING
    assert room.rev == rev
    room.end()
    rev = room.rev
    room.end()  # no-op in ENDED
    assert room.rev == rev


def test_next_round_requires_title_and_keeps_state_on_failure() -> None:
    room = make_room()
    (a,) = join(room, 1)
    room.start("問題1")
    room.answer(a, "ok")
    rev = room.rev
    with raises(ErrorCode.INVALID_INPUT):
        room.next_round("   ")
    assert (room.round, room.rev, room.history) == (1, rev, [])
    assert a in room.answers


def test_end_allowed_from_waiting() -> None:
    room = make_room()
    room.end()
    assert room.status == Status.ENDED
    assert room.history == []


def test_answers_rejected_outside_answering() -> None:
    room = make_room()
    (a,) = join(room, 1)
    with raises(ErrorCode.INVALID_STATE):
        room.answer(a, "ok")
    assert room.answers == {}


def test_rematch_clears_done() -> None:
    room = make_room()
    a, b = join(room, 2)
    room.start("問題")
    room.answer(a, "ok")
    room.answer(b, "help")
    room.match()
    finish_group(room, b)
    assert room.groups[0].done
    room.match()
    assert room.status == Status.MATCHED
    assert not room.groups[0].done
    assert not room.groups[0].done_by


def test_group_done_marks_whole_group_only() -> None:
    room = make_room()
    ids = join(room, 4)
    room.start("問題")
    for sid, choice in zip(ids, ["ok", "help", "ok", "help"], strict=True):
        room.answer(sid, choice)  # type: ignore[arg-type]
    room.match()
    finish_group(room, ids[0])
    done = [mg.done for mg in room.groups]
    assert sorted(done) == [False, True]


def test_group_done_ignored_outside_matched() -> None:
    room = make_room()
    (a,) = join(room, 1)
    rev = room.rev
    room.group_done(a)
    assert room.rev == rev


def test_archive_skipped_with_zero_answers() -> None:
    room = make_room()
    join(room, 2)
    room.start("問題")
    room.next_round("次の問題")
    room.end()
    assert room.history == []
    summary = teacher_view(room)["summary"]
    assert summary is not None
    assert summary["roundCount"] == 0


def test_reset_keeps_connected_and_drops_disconnected() -> None:
    room = make_room()
    online = join(room, 2, connected=True)
    offline = join(room, 2, connected=False)
    room.start("問題")
    room.answer(online[0], "ok")
    room.end()
    room.reset()
    assert set(room.participants) == set(online)
    assert not set(offline) & set(room.participants)
    assert (room.status, room.round, room.title) == (Status.WAITING, 1, "第1問")
    assert room.history == []
    assert room.answers == {}


def test_student_dropped_by_reset_can_rejoin_a_locked_room() -> None:
    room = make_room()
    (offline,) = join(room, 1, connected=False)
    room.reset()
    room.set_lock(True)
    room.admit(offline, "もどってきた")
    assert offline in room.participants
    with raises(ErrorCode.ROOM_LOCKED):
        room.admit("stranger", "しらない人")


def test_students_dropped_by_resets_are_capped() -> None:
    room = make_room()
    first = f"dropped_{0:04d}"
    room.admit(first, "さいしょ")
    room.reset()
    # Many more join/reset cycles than the cap: the set stays bounded, newest kept.
    for i in range(1, MAX_PARTICIPANTS * 6):
        room.admit(f"dropped_{i:04d}", "だれか")
        room.reset()
    room.set_lock(True)
    room.admit(f"dropped_{MAX_PARTICIPANTS * 6 - 1:04d}", "さいご")
    with raises(ErrorCode.ROOM_LOCKED):
        room.admit(first, "さいしょ")


def test_remove_participant() -> None:
    room = make_room()
    a, _b = join(room, 2)
    room.start("問題")
    room.answer(a, "ok")
    public_id = room.participants[a].public_id
    assert room.remove_participant(public_id) == a
    assert a not in room.participants
    assert a not in room.answers
    with raises(ErrorCode.REMOVED):
        room.answer(a, "ok")
    with raises(ErrorCode.INVALID_INPUT):
        room.remove_participant("deadbeef0000")


def test_rename_updates_answer_and_group_names() -> None:
    room = make_room()
    a, b = join(room, 2)
    room.start("問題")
    room.answer(a, "ok")
    room.answer(b, "help")
    room.match()
    room.rename(a, "あたらしい")
    view = student_view(room, b)
    assert view["matchInfo"] is not None
    assert view["matchInfo"]["partners"][0]["name"] == "あたらしい"


def test_student_view_never_leaks_other_answers() -> None:
    room = make_room()
    a, b = join(room, 2)
    room.start("問題")
    room.answer(a, "help")
    room.answer(b, "ok")
    view = student_view(room, a)
    assert view["myAnswer"] == "help"
    assert "okNames" not in view
    room.match()
    view = student_view(room, a)
    assert view["matchInfo"] is not None
    assert view["matchInfo"]["myRole"] == "learn"
    assert view["matchInfo"]["partners"] == [
        {"name": room.participants[b].name, "role": "teach", "checked": False}
    ]


def test_total_joined_formula() -> None:
    room = make_room()
    a, b = join(room, 2)
    room.start("問題")
    room.answer(a, "ok")
    room.answer(b, "ok")
    room.remove_participant(room.participants[a].public_id)
    assert room.total_joined == max(len(room.participants), len(room.answers)) == 1


def test_late_joiner_during_matched_sees_no_match() -> None:
    room = make_room()
    a, b = join(room, 2)
    room.start("問題")
    room.answer(a, "ok")
    room.answer(b, "help")
    room.match()
    (late,) = join(room, 1)
    view = student_view(room, late)
    assert view["status"] == Status.MATCHED
    assert view["matchInfo"] is None


def test_late_join_mid_answering_with_and_without_answering() -> None:
    room = make_room()
    a, b = join(room, 2)
    room.start("第1問")
    room.answer(a, "ok")
    room.answer(b, "help")

    # Late joiner C enters mid-ANSWERING and does NOT answer.
    room.admit("late_silent", "遅刻C")
    room.connect("late_silent")
    tv = teacher_view(room)
    assert tv["totalJoined"] == 3
    assert tv["totalAnswered"] == 2
    assert tv["unansweredNames"] == ["遅刻C"]
    assert len(tv["okNames"]) + len(tv["unsureNames"]) + len(tv["helpNames"]) == tv["totalAnswered"]
    assert tv["totalAnswered"] + len(tv["unansweredNames"]) == tv["totalJoined"]

    # Late joiner D enters mid-ANSWERING and DOES answer.
    room.admit("late_active", "遅刻D")
    room.connect("late_active")
    room.answer("late_active", "unsure")
    tv = teacher_view(room)
    assert tv["totalJoined"] == 4
    assert tv["totalAnswered"] == 3
    assert tv["unsureNames"] == ["遅刻D"]
    assert tv["unansweredNames"] == ["遅刻C"]

    # Matching includes D, leaves C in NoMatch, and keeps stats consistent.
    room.match()
    assert student_view(room, "late_active")["matchInfo"] is not None
    assert student_view(room, "late_silent")["matchInfo"] is None
    tv = teacher_view(room)
    assert (tv["totalJoined"], tv["totalAnswered"], tv["unansweredNames"]) == (4, 3, ["遅刻C"])

    room.end()
    summary = teacher_view(room)["summary"]
    assert summary is not None
    assert summary["totalJoined"] == 4
    assert summary["roundCount"] == 1
    assert summary["rounds"][0]["answered"] == 3
    assert (
        summary["rounds"][0]["ok"],
        summary["rounds"][0]["unsure"],
        summary["rounds"][0]["help"],
    ) == (1, 1, 1)
    by_name = {s["name"]: s["choices"] for s in summary["students"]}
    assert by_name["遅刻C"] == [None]
    assert by_name["遅刻D"] == ["unsure"]
    assert student_view(room, "late_silent")["record"] == []


def test_late_join_mid_matched_joins_next_round_cleanly() -> None:
    room = make_room()
    a, b = join(room, 2)
    room.start("第1問")
    room.answer(a, "ok")
    room.answer(b, "help")
    room.match()

    # Late joiner enters during MATCHED in an unlocked room: immediately admitted.
    room.admit("late_m", "遅刻M")
    room.connect("late_m")
    tv = teacher_view(room)
    assert (tv["totalJoined"], tv["totalAnswered"]) == (3, 2)
    assert tv["unansweredNames"] == ["遅刻M"]

    sv = student_view(room, "late_m")
    assert sv["status"] == Status.MATCHED
    assert sv["matchInfo"] is None
    assert sv["myAnswer"] is None
    with raises(ErrorCode.INVALID_STATE):
        room.answer("late_m", "ok")
    with raises(ErrorCode.INVALID_STATE):
        room.call_teacher("late_m", True)
    rev = room.rev
    room.group_done("late_m")  # silent no-op for ungrouped student
    assert room.rev == rev

    # Next round: late joiner participates normally.
    room.next_round("第2問")
    room.answer("late_m", "ok")
    room.answer(a, "unsure")
    room.end()

    summary = teacher_view(room)["summary"]
    assert summary is not None
    assert summary["totalJoined"] == 3
    assert summary["roundCount"] == 2
    assert [r["answered"] for r in summary["rounds"]] == [2, 2]
    by_name = {s["name"]: s["choices"] for s in summary["students"]}
    assert by_name["遅刻M"] == [None, "ok"]


def test_host_removal_before_after_answering_matching_and_ending() -> None:
    room = make_room()
    a, b, c, d = join(room, 4)
    room.start("第1問")
    room.answer(a, "ok")
    room.answer(b, "help")
    room.answer(c, "unsure")

    # 1. Remove before answering (d): unanswered shrinks, answered unchanged.
    room.remove_participant(room.participants[d].public_id)
    tv = teacher_view(room)
    assert (tv["totalJoined"], tv["totalAnswered"], tv["unansweredNames"]) == (3, 3, [])

    # 2. Remove after answering while ANSWERING (c): both joined and answered shrink.
    room.remove_participant(room.participants[c].public_id)
    tv = teacher_view(room)
    assert (tv["totalJoined"], tv["totalAnswered"]) == (2, 2)
    assert tv["unsureNames"] == []

    # 3. Match a & b, then remove b while MATCHED: current-round answer removed,
    #    formed group snapshot stays, and archive counts only remaining answers.
    room.match()
    room.remove_participant(room.participants[b].public_id)
    tv = teacher_view(room)
    assert (tv["totalJoined"], tv["totalAnswered"]) == (1, 1)
    assert tv["helpNames"] == []
    assert len(tv["groups"]) == 1

    # Archive round 1 (a answered ok), start round 2, then remove a after ENDED.
    room.next_round("第2問")
    room.admit("new_e", "生徒E")
    room.connect("new_e")
    room.answer("new_e", "ok")
    room.end()
    room.remove_participant(room.participants[a].public_id)

    summary = teacher_view(room)["summary"]
    assert summary is not None
    # Both a (archived in round 1, later removed) and new_e (active) are counted so
    # totalJoined never drops below len(students) or any round's answered count.
    assert summary["totalJoined"] == 2
    assert len(summary["students"]) == 2
    assert all(summary["totalJoined"] >= r["answered"] for r in summary["rounds"])


def test_open_recheck_handles_removed_students_after_ended() -> None:
    room = make_room()
    room.set_recheck(True)
    a, b = join(room, 2)
    room.start("第1問")
    room.answer(a, "help")
    room.answer(b, "ok")
    room.match()
    room.end()

    summary = teacher_view(room)["summary"]
    assert summary is not None
    assert summary["openRecheck"] == {"title": "第1問", "asked": 2, "answered": 0}

    # Removing a before they submit recheck reduces asked so openRecheck can finish.
    room.remove_participant(room.participants[a].public_id)
    summary = teacher_view(room)["summary"]
    assert summary is not None
    assert summary["openRecheck"] == {"title": "第1問", "asked": 1, "answered": 0}

    # b submits recheck, then is removed: already-submitted recheck stays counted.
    room.recheck(b, "ok")
    room.remove_participant(room.participants[b].public_id)
    summary = teacher_view(room)["summary"]
    assert summary is not None
    assert summary["openRecheck"] == {"title": "第1問", "asked": 1, "answered": 1}
    assert summary["totalJoined"] == 2


def test_mid_round_disconnect_preserves_stats() -> None:
    room = make_room()
    a, b = join(room, 2)
    room.start("第1問")
    room.answer(a, "ok")
    room.disconnect(a)
    room.disconnect(b)
    tv = teacher_view(room)
    assert (tv["totalJoined"], tv["totalAnswered"]) == (2, 1)
    assert tv["okNames"] == ["生徒0"]
    assert tv["unansweredNames"] == ["生徒1"]
    assert all(not p["online"] for p in tv["participants"])


def test_store_ttl_sweep_and_room_cap() -> None:
    clock = Clock()
    rooms = RoomStore(clock=clock, max_rooms=2)
    first = rooms.create()
    rooms.create()
    assert first.code.isdigit()
    assert len(first.code) == 6
    with raises(ErrorCode.ROOM_LIMIT_REACHED):
        rooms.create()
    clock.now += ROOM_TTL_SECONDS + 1
    assert rooms.get(first.code) is None
    assert len(rooms.sweep()) == 1
    assert len(rooms) == 0
    rooms.create()


def test_activity_extends_ttl() -> None:
    clock = Clock()
    rooms = RoomStore(clock=clock)
    room = rooms.create()
    clock.now += ROOM_TTL_SECONDS - 10
    room.set_lock(True)
    clock.now += 20
    assert rooms.get(room.code) is room
