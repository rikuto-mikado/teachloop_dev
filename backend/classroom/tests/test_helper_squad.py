"""先生をよぶ on/off and おたすけ隊 (peer helpers): dispatch, relay, loop, cleanup.

おたすけ隊 is an overlay: a helper visits another group but always stays a member of their
own, so no group ever empties and every count (members, 教え合い完了, pair history, the
summary) stays exactly as it was.
"""

from __future__ import annotations

import random

import pytest

from classroom.protocol import HELPER_OFFER_SECONDS, Choice, ErrorCode, Status
from classroom.snapshots import student_view, teacher_view
from classroom.store import DomainError, MatchedGroup, Room


class Clock:
    def __init__(self) -> None:
        self.now = 1_000_000.0

    def __call__(self) -> float:
        return self.now


def make_room(n: int = 8, seed: int = 3) -> tuple[Room, list[str], Clock]:
    clock = Clock()
    room = Room("123456", "t" * 43, clock=clock, rng=random.Random(seed))
    ids = []
    for i in range(n):
        sid = f"student_{i:03d}"
        room.admit(sid, f"生徒{i}")
        room.connect(sid)
        ids.append(sid)
    return room, ids, clock


def matched(room: Room, ids: list[str], choices: list[Choice] | None = None) -> None:
    room.start("一次関数")
    for i, sid in enumerate(ids):
        room.answer(sid, choices[i] if choices else ("ok" if i % 2 == 0 else "help"))
    room.match()


def raises(code: ErrorCode) -> pytest.RaisesExc[DomainError]:
    return pytest.raises(DomainError, match=code.value)


def members(mg: MatchedGroup) -> list[str]:
    return [m.student_id for m in mg.group.members]


def finish(room: Room, mg: MatchedGroup) -> None:
    for sid in members(mg):
        room.group_done(sid)


def squad_room(n: int = 8) -> tuple[Room, list[str], Clock]:
    """Squad on, four pairs; groups 1 and 2 are done (their four members can help)."""
    room, ids, clock = make_room(n)
    room.set_helper_squad(True)
    matched(room, ids)
    assert len(room.groups) == n // 2
    finish(room, room.groups[0])
    finish(room, room.groups[1])
    return room, ids, clock


def check_invariants(room: Room) -> None:
    """The cap and the overlay, whatever happened before."""
    everyone = [sid for mg in room.groups for sid in members(mg)]
    assert len(everyone) == len(set(everyone)), "each student is in exactly one group"
    targets: dict[str, int] = {}
    for index, mg in enumerate(room.groups):
        assert not (mg.peer_offer and mg.peer_helper), "at most one helper per group"
        for helper_id in (mg.peer_offer.helper_id if mg.peer_offer else None, mg.peer_helper):
            if helper_id is None:
                continue
            assert helper_id not in members(mg), "nobody helps their own group"
            assert helper_id not in targets, "one group per helper"
            targets[helper_id] = index + 1
        if mg.peer_offer or mg.peer_helper:
            assert mg.peer_requested_at is not None
            assert not mg.done
    for sid, helper in room.squad.items():
        assert room.group_of(sid) is not None
        if helper.status == "standby":
            assert helper.group_no is None
            assert sid not in targets
        else:
            assert targets.get(sid) == helper.group_no


# ------------------------------------------------------------------ 先生をよぶ on/off


def test_help_call_is_on_by_default_and_the_squad_off() -> None:
    room, ids, _ = make_room()
    assert teacher_view(room)["helpCallEnabled"] is True
    assert teacher_view(room)["helperSquadEnabled"] is False
    view = student_view(room, ids[0])
    assert view["helpCallEnabled"] is True
    assert view["helperSquadEnabled"] is False
    assert view["squad"] is None
    assert view["helpedCount"] == 0
    rev = room.rev
    room.set_help_call(True)
    room.set_helper_squad(False)
    assert room.rev == rev, "no change, no new revision"


def test_turning_help_calls_off_closes_open_calls_and_refuses_new_ones() -> None:
    room, ids, _ = make_room()
    matched(room, ids)
    caller = members(room.groups[0])[0]
    room.call_teacher(caller, True)
    room.call_teacher(members(room.groups[1])[0], True)
    assert room.help_order() == {1: 1, 2: 2}

    room.set_help_call(False)
    assert all(mg.help_called_at is None for mg in room.groups), "no call left in limbo"
    assert student_view(room, caller)["helpCallEnabled"] is False
    with raises(ErrorCode.INVALID_STATE):
        room.call_teacher(caller, True)
    rev = room.rev
    room.call_teacher(caller, False)  # cancelling always works (here: nothing to cancel)
    assert room.rev == rev

    room.set_help_call(True)  # mid-round: available again at once
    room.call_teacher(caller, True)
    assert room.groups[0].help_called_at is not None


def test_help_call_setting_survives_rounds_and_resets() -> None:
    room, ids, _ = make_room()
    room.set_help_call(False)
    room.set_helper_squad(True)
    matched(room, ids)
    room.next_round("次")
    room.end()
    room.reset()
    assert room.help_call_enabled is False
    assert room.helper_squad_enabled is True


# ------------------------------------------------------------------ joining


def test_joining_needs_the_setting_class_time_and_a_done_group() -> None:
    room, ids, _ = make_room()
    matched(room, ids)
    done = room.groups[0]
    finish(room, done)
    helper = members(done)[0]
    with raises(ErrorCode.INVALID_STATE):
        room.squad_join(helper, True)  # squad off
    room.set_helper_squad(True)
    working = members(room.groups[1])[0]
    with raises(ErrorCode.INVALID_STATE):
        room.squad_join(working, True)  # own group not done yet
    assert student_view(room, working)["squad"] is None, "only offered once done"
    assert student_view(room, helper)["squad"] == {
        "status": "off",
        "missed": False,
        "offer": None,
        "visit": None,
    }

    room.squad_join(helper, True)
    rev = room.rev
    room.squad_join(helper, True)  # repeated: no-op
    assert room.rev == rev
    view = student_view(room, helper)["squad"]
    assert view is not None
    assert view["status"] == "standby"
    # Every group still working sees how many helpers are free.
    info = student_view(room, working)["matchInfo"]
    assert info is not None
    assert info["squadStandby"] == 1
    finished_info = student_view(room, helper)["matchInfo"]
    assert finished_info is not None
    assert finished_info["squadStandby"] == 0

    room.squad_join(helper, False)  # leave standby any time
    view = student_view(room, helper)["squad"]
    assert view is not None
    assert view["status"] == "off"


def test_only_working_non_class_wide_groups_can_call_a_helper() -> None:
    room, ids, _ = make_room(4)
    room.set_helper_squad(True)
    matched(room, ids, ["help", "help", "help", "help"])  # one class-wide group
    assert room.groups[0].group.type == "all_help"
    with raises(ErrorCode.INVALID_STATE):
        room.peer_call(ids[0], True)

    room2, _, _ = squad_room()
    with raises(ErrorCode.INVALID_STATE):
        room2.peer_call(members(room2.groups[0])[0], True)  # already done
    room2.set_helper_squad(False)
    with raises(ErrorCode.INVALID_STATE):
        room2.peer_call(members(room2.groups[2])[0], True)  # squad off


# ------------------------------------------------------------------ dispatch & relay


def test_a_request_is_offered_to_exactly_one_free_helper() -> None:
    room, _, clock = squad_room()
    helpers = members(room.groups[0]) + members(room.groups[1])
    for sid in helpers:
        room.squad_join(sid, True)
    asker, mate = members(room.groups[2])
    room.peer_call(asker, True)
    room.peer_call(mate, True)  # the partner taps too: still one request
    mg = room.groups[2]
    assert mg.peer_offer is not None
    offered = mg.peer_offer.helper_id
    assert offered in helpers
    assert mg.peer_offer.expires_at_ms == int(clock.now * 1000) + HELPER_OFFER_SECONDS * 1000
    assert sum(1 for h in room.squad.values() if h.status == "offered") == 1

    peer = student_view(room, mate)["matchInfo"]
    assert peer is not None
    assert peer["peerHelp"] is not None
    assert peer["peerHelp"]["status"] == "searching"
    assert peer["peerHelp"]["helperName"] is None, "who is asked stays private"
    squad = student_view(room, offered)["squad"]
    assert squad is not None
    assert squad["status"] == "offered"
    assert squad["offer"] is not None
    assert squad["offer"]["groupNo"] == 3
    assert squad["offer"]["durationSec"] == HELPER_OFFER_SECONDS
    host_group = teacher_view(room)["groups"][2]
    assert host_group["peerHelp"] is not None
    assert host_group["peerHelp"]["status"] == "searching"
    assert host_group["helpCalledAt"] is None, "peer requests never enter the teacher's queue"
    check_invariants(room)


def test_accepting_starts_a_visit_without_moving_anyone() -> None:
    room, _, _ = squad_room()
    helper = members(room.groups[0])[0]
    room.squad_join(helper, True)
    asker = members(room.groups[2])[0]
    room.peer_call(asker, True)
    before = teacher_view(room)
    room.squad_respond(helper, 3, True)

    mg = room.groups[2]
    assert mg.peer_helper == helper
    assert mg.peer_offer is None
    assert room.helped[helper] == 1
    after = teacher_view(room)
    # Overlay: same groups, same members, same counts — the helper is still in group 1.
    assert [[m["name"] for m in g["members"]] for g in after["groups"]] == [
        [m["name"] for m in g["members"]] for g in before["groups"]
    ]
    assert [g["memberCount"] for g in after["groups"]] == [2, 2, 2, 2]
    home = after["groups"][0]["members"]
    assert {m["name"]: (m["squad"], m["visitingGroupNo"]) for m in home}[
        room.participants[helper].name
    ] == ("helping", 3)
    visited = after["groups"][2]
    assert visited["peerHelp"] == {
        "status": "helping",
        "requestedAt": mg.peer_requested_at,
        "helperName": room.participants[helper].name,
        "since": mg.peer_since,
    }
    # The group sees who came; the helper sees the group they are with.
    info = student_view(room, asker)["matchInfo"]
    assert info is not None
    assert info["peerHelp"] is not None
    assert info["peerHelp"]["helperName"] == room.participants[helper].name
    squad = student_view(room, helper)["squad"]
    assert squad is not None
    assert squad["visit"] is not None
    assert squad["visit"]["groupNo"] == 3
    assert {m["name"] for m in squad["visit"]["members"]} == {
        room.participants[sid].name for sid in members(mg)
    }
    # The helper's own home group is untouched: still done, still theirs.
    own = student_view(room, helper)["matchInfo"]
    assert own is not None
    assert own["groupNo"] == 1
    assert own["done"] is True
    # The visit does not count towards the visited group's 教え合い完了.
    assert visited["checkedCount"] == 0
    assert visited["memberCount"] == 2
    room.group_done(helper)  # a no-op for the visited group: the helper's group is their own
    assert room.checked_count(mg) == 0
    check_invariants(room)


def test_decline_relays_to_the_next_helper_and_never_back() -> None:
    room, _, _ = squad_room()
    helpers = members(room.groups[0]) + members(room.groups[1])
    for sid in helpers:
        room.squad_join(sid, True)
    room.peer_call(members(room.groups[2])[0], True)
    mg = room.groups[2]
    asked: list[str] = []
    while mg.peer_offer is not None:
        offered = mg.peer_offer.helper_id
        assert offered not in asked, "a helper who passed is never asked again"
        asked.append(offered)
        room.squad_respond(offered, 3, False)
        check_invariants(room)
    assert sorted(asked) == sorted(helpers)
    # Nobody left who could come: the group waits (kindly told), the helpers are free.
    info = student_view(room, members(mg)[0])["matchInfo"]
    assert info is not None
    assert info["peerHelp"] is not None
    assert info["peerHelp"]["status"] == "waiting"
    assert all(h.status == "standby" for h in room.squad.values())

    # A helper who frees up later (here: a new one) is asked at once.
    finish(room, room.groups[3])
    newcomer = members(room.groups[3])[0]
    room.squad_join(newcomer, True)
    assert mg.peer_offer is not None
    assert mg.peer_offer.helper_id == newcomer


def test_an_unanswered_offer_runs_out_and_moves_on() -> None:
    room, _, clock = squad_room()
    first, second = members(room.groups[0])
    room.squad_join(first, True)
    room.peer_call(members(room.groups[2])[0], True)
    mg = room.groups[2]
    assert mg.peer_offer is not None
    assert mg.peer_offer.helper_id == first
    room.squad_join(second, True)  # joins while the offer is out: free for the next one

    clock.now += HELPER_OFFER_SECONDS - 1
    assert room.expire_offers() is False
    clock.now += 1
    rev = room.rev
    assert room.expire_offers() is True
    assert room.rev > rev
    # The silent helper leaves standby (their phone is probably away) and is told once.
    assert first not in room.squad
    squad = student_view(room, first)["squad"]
    assert squad is not None
    assert squad["status"] == "off"
    assert squad["missed"] is True
    # … and the request went straight on to the next free helper.
    assert mg.peer_offer is not None
    assert mg.peer_offer.helper_id == second
    assert room.next_offer_deadline_ms() == int(clock.now * 1000) + HELPER_OFFER_SECONDS * 1000
    # A late answer to the expired offer can never land.
    with raises(ErrorCode.INVALID_STATE):
        room.squad_respond(first, 3, True)
    room.squad_join(first, True)  # joining again clears the notice
    squad = student_view(room, first)["squad"]
    assert squad is not None
    assert squad["missed"] is False
    check_invariants(room)


def test_a_stale_or_foreign_answer_is_refused() -> None:
    room, _, clock = squad_room()
    helper, other = members(room.groups[0])
    room.squad_join(helper, True)
    room.peer_call(members(room.groups[2])[0], True)
    with raises(ErrorCode.INVALID_STATE):
        room.squad_respond(helper, 4, True)  # not the group offered
    with raises(ErrorCode.INVALID_STATE):
        room.squad_respond(helper, True, True)  # a bool is no groupNo
    with raises(ErrorCode.INVALID_STATE):
        room.squad_respond(other, 3, True)  # not asked at all
    clock.now += HELPER_OFFER_SECONDS
    with raises(ErrorCode.INVALID_STATE):
        room.squad_respond(helper, 3, True)  # ran out, even before the watcher ran
    assert room.groups[2].peer_helper is None


def test_oldest_request_is_served_first() -> None:
    room, _, clock = squad_room()
    helper = members(room.groups[0])[0]
    room.peer_call(members(room.groups[3])[0], True)
    clock.now += 5
    room.peer_call(members(room.groups[2])[0], True)
    room.squad_join(helper, True)
    assert room.groups[3].peer_offer is not None, "group 4 asked first"
    assert room.groups[2].peer_offer is None


# ------------------------------------------------------------------ the loop


def test_helpers_loop_back_to_standby_and_on_to_the_next_group() -> None:
    room, _, _ = squad_room()
    helper = members(room.groups[0])[0]
    room.squad_join(helper, True)
    room.peer_call(members(room.groups[2])[0], True)
    room.peer_call(members(room.groups[3])[0], True)
    room.squad_respond(helper, 3, True)
    assert room.groups[3].peer_offer is None, "busy helpers are not asked"

    # おたすけ完了 → standby → the waiting group 4 is offered to them right away.
    room.squad_finish(helper)
    assert room.groups[2].peer_requested_at is None, "group 3's request is over"
    assert room.squad[helper].status == "offered"
    assert room.groups[3].peer_offer is not None
    room.squad_respond(helper, 4, True)

    # The helped group finishing ends the visit too.
    finish(room, room.groups[3])
    assert room.groups[3].peer_helper is None
    assert room.squad[helper].status == "standby"
    assert room.helped[helper] == 2
    assert student_view(room, helper)["helpedCount"] == 2
    rev = room.rev
    room.squad_finish(helper)  # already over: silent no-op
    assert room.rev == rev


def test_the_group_can_thank_and_end_the_visit_or_cancel_a_request() -> None:
    room, _, _ = squad_room()
    helper = members(room.groups[0])[0]
    room.squad_join(helper, True)
    asker = members(room.groups[2])[0]
    room.peer_call(asker, True)
    room.peer_call(asker, False)  # cancelled while the offer is out
    assert room.groups[2].peer_offer is None
    assert room.squad[helper].status == "standby"
    assert helper not in room.groups[2].peer_declined

    room.peer_call(asker, True)
    room.squad_respond(helper, 3, True)
    room.peer_call(asker, False)  # ありがとう
    assert room.groups[2].peer_helper is None
    assert room.squad[helper].status == "standby"
    assert room.helped[helper] == 1


def test_leaving_the_squad_declines_an_offer_or_ends_a_visit() -> None:
    room, _, _ = squad_room()
    first, second = members(room.groups[0])
    room.squad_join(first, True)
    room.peer_call(members(room.groups[2])[0], True)
    room.squad_join(second, True)
    room.squad_join(first, False)  # offered → leaving passes it on
    mg = room.groups[2]
    assert mg.peer_offer is not None
    assert mg.peer_offer.helper_id == second
    room.squad_respond(second, 3, True)
    room.squad_join(second, False)  # helping → the visit ends
    assert mg.peer_helper is None
    assert mg.peer_requested_at is None
    assert room.squad == {}


def test_a_visiting_helper_writes_in_the_groups_chat() -> None:
    room, _, _ = squad_room()
    room.set_chat(True)
    helper = members(room.groups[0])[0]
    with raises(ErrorCode.INVALID_STATE):
        room.helper_chat(helper, "こんにちは")  # not helping anyone
    room.squad_join(helper, True)
    asker = members(room.groups[2])[0]
    room.peer_call(asker, True)
    room.squad_respond(helper, 3, True)
    assert room.helper_chat(helper, "どこでつまってる？") == 3

    info = student_view(room, asker)["matchInfo"]
    assert info is not None
    assert info["chat"] is not None
    message = info["chat"][-1]
    assert message["fromHelper"] is True
    assert message["mine"] is False
    squad = student_view(room, helper)["squad"]
    assert squad is not None
    assert squad["visit"] is not None
    assert squad["visit"]["chat"] is not None
    assert squad["visit"]["chat"][-1]["mine"] is True
    # Group chat scopes include the visitor (they must see replies).
    assert helper in room.mates_of(asker)
    assert room.group_member_ids(3) == frozenset({*members(room.groups[2]), helper})
    # Their own group's chat is untouched.
    own = student_view(room, helper)["matchInfo"]
    assert own is not None
    assert own["chat"] == []
    room.set_chat(False)
    with raises(ErrorCode.INVALID_STATE):
        room.helper_chat(helper, "まだいる？")


# ------------------------------------------------------------------ lifecycle


@pytest.mark.parametrize("change", ["rematch", "next_round", "end", "reset", "squad_off"])
def test_every_round_change_clears_the_squad(change: str) -> None:
    room, _, _ = squad_room()
    helper = members(room.groups[0])[0]
    room.squad_join(helper, True)
    room.peer_call(members(room.groups[2])[0], True)
    room.squad_respond(helper, 3, True)
    room.peer_call(members(room.groups[3])[0], True)
    if change == "rematch":
        room.match()
    elif change == "next_round":
        room.next_round("次")
    elif change == "end":
        room.end()
    elif change == "reset":
        room.reset()
    else:
        room.set_helper_squad(False)
    assert room.squad == {}
    assert room.squad_missed == set()
    assert all(
        mg.peer_requested_at is None and mg.peer_offer is None and mg.peer_helper is None
        for mg in room.groups
    )
    assert room.next_offer_deadline_ms() is None
    # helpedCount lasts the session: kept by round changes, cleared by a reset.
    assert room.helped.get(helper, 0) == (0 if change == "reset" else 1)
    if change == "end":
        assert student_view(room, helper)["helpedCount"] == 1
        assert student_view(room, helper)["status"] == Status.ENDED


def test_a_new_session_starts_counting_again() -> None:
    room, _, _ = squad_room()
    helper = members(room.groups[0])[0]
    room.helped[helper] = 3
    room.end()
    room.reset()
    room.start("新しい授業")
    assert room.helped == {}


def test_removing_a_helper_moves_their_offer_on_or_ends_their_visit() -> None:
    room, _, _ = squad_room()
    first, second = members(room.groups[0])
    room.squad_join(first, True)
    room.peer_call(members(room.groups[2])[0], True)
    room.squad_join(second, True)
    mg = room.groups[2]
    room.remove_participant(room.participants[first].public_id)
    assert first not in room.squad
    assert mg.peer_offer is not None
    assert mg.peer_offer.helper_id == second
    room.squad_respond(second, 3, True)
    room.remove_participant(room.participants[second].public_id)
    assert mg.peer_helper is None
    assert mg.peer_requested_at is None
    # Home groups keep their (snapshot) members: no 0-member card, ever.
    assert len(room.groups[0].group.members) == 2
    check_invariants(room)


def test_removing_the_last_working_member_withdraws_the_request() -> None:
    room, _, _ = squad_room()
    helper = members(room.groups[0])[0]
    room.squad_join(helper, True)
    a, b = members(room.groups[2])
    room.peer_call(a, True)
    room.group_done(b)  # b checked off; removing a then completes the group
    room.remove_participant(room.participants[a].public_id)
    assert room.groups[2].done is True
    assert room.groups[2].peer_offer is None
    assert room.squad[helper].status == "standby"


def test_offline_helpers_are_not_asked_until_they_are_back() -> None:
    room, _, _ = squad_room()
    helper = members(room.groups[0])[0]
    room.squad_join(helper, True)
    room.disconnect(helper)
    info = student_view(room, members(room.groups[2])[0])["matchInfo"]
    assert info is not None
    assert info["squadStandby"] == 0
    room.peer_call(members(room.groups[2])[0], True)
    assert room.groups[2].peer_offer is None, "nobody online to ask: the group waits"
    room.connect(helper)
    assert room.groups[2].peer_offer is not None


def test_random_play_never_breaks_the_cap_or_the_overlay() -> None:
    """Thousands of random actions on a 50-student class: the invariants always hold."""
    for seed in range(12):
        rng = random.Random(seed)
        room, ids, clock = make_room(50, seed=seed)
        room.set_helper_squad(True)
        room.set_chat(True)
        matched(room, ids, [rng.choice(["ok", "unsure", "help"]) for _ in ids])
        sizes = [len(mg.group.members) for mg in room.groups]
        for _ in range(400):
            sid = rng.choice(ids)
            action = rng.randrange(7)
            try:
                if action == 0:
                    room.group_done(sid)
                elif action == 1:
                    room.squad_join(sid, rng.random() < 0.8)
                elif action == 2:
                    room.peer_call(sid, rng.random() < 0.7)
                elif action == 3:
                    helper = room.squad.get(sid)
                    group_no = helper.group_no if helper and helper.group_no else 1
                    room.squad_respond(sid, group_no, rng.random() < 0.6)
                elif action == 4:
                    room.squad_finish(sid)
                elif action == 5:
                    clock.now += rng.choice([1, 5, HELPER_OFFER_SECONDS])
                    room.expire_offers()
                else:
                    room.disconnect(sid) if rng.random() < 0.5 else room.connect(sid)
            except DomainError:
                pass
            check_invariants(room)
            for mg in room.groups:
                assert len(room.active_members(mg)) >= 1
        assert [len(mg.group.members) for mg in room.groups] == sizes, "nobody ever moved"
        assert sum(room.helped.values()) >= 0
