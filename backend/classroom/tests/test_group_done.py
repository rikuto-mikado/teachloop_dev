"""教え合い完了 is unanimous: per-member check-offs (SPEC.md §5.1 "Group done")."""

from __future__ import annotations

import random

import pytest

from classroom.protocol import Choice, ErrorCode, Status
from classroom.snapshots import student_view, teacher_view
from classroom.store import DomainError, MatchedGroup, Room


def make_room(n: int, seed: int = 3) -> tuple[Room, list[str]]:
    room = Room("123456", "t" * 43, clock=lambda: 1_000_000.0, rng=random.Random(seed))
    ids = []
    for i in range(n):
        sid = f"student_{i:03d}"
        room.admit(sid, f"生徒{i}")
        room.connect(sid)
        ids.append(sid)
    return room, ids


def matched(room: Room, ids: list[str], choices: list[Choice]) -> None:
    room.start("一次関数")
    for sid, choice in zip(ids, choices, strict=True):
        room.answer(sid, choice)
    room.match()


def group(room: Room, student_id: str) -> MatchedGroup:
    found = room.group_of(student_id)
    assert found is not None
    return found[1]


def mates(room: Room, student_id: str) -> list[str]:
    return sorted(room.mates_of(student_id) - {student_id})


def remove(room: Room, student_id: str) -> None:
    room.remove_participant(room.participants[student_id].public_id)


def test_one_check_off_is_progress_not_done() -> None:
    room, ids = make_room(2)
    matched(room, ids, ["ok", "help"])
    a, b = ids
    room.group_done(a)
    assert not group(room, a).done
    g = teacher_view(room)["groups"][0]
    assert (g["done"], g["checkedCount"], g["memberCount"]) == (False, 1, 2)
    assert {m["name"]: m["checked"] for m in g["members"]} == {"生徒0": True, "生徒1": False}
    assert teacher_view(room)["doneGroups"] == 0

    mine = student_view(room, a)["matchInfo"]
    theirs = student_view(room, b)["matchInfo"]
    assert mine is not None
    assert theirs is not None
    assert (mine["myChecked"], mine["checkedCount"], mine["memberCount"]) == (True, 1, 2)
    assert (theirs["myChecked"], theirs["partners"][0]["checked"]) == (False, True)

    room.group_done(b)
    assert group(room, a).done
    assert teacher_view(room)["doneGroups"] == 1
    info = student_view(room, a)["matchInfo"]
    assert info is not None
    assert (info["done"], info["checkedCount"]) == (True, 2)


def test_repeated_check_off_changes_nothing() -> None:
    room, ids = make_room(2)
    matched(room, ids, ["ok", "help"])
    room.group_done(ids[0])
    rev = room.rev
    room.group_done(ids[0])
    room.group_done(ids[1], checked=False)  # undoing a check-off that was never made
    assert room.rev == rev


def test_undo_while_waiting_but_final_once_done() -> None:
    room, ids = make_room(2)
    matched(room, ids, ["ok", "help"])
    a, b = ids
    room.group_done(a)
    room.group_done(a, checked=False)
    assert group(room, a).done_by == set()
    room.group_done(a)
    room.group_done(b)
    rev = room.rev
    # The partner's finishing tap won the race: the undo is a silent no-op.
    room.group_done(a, checked=False)
    assert room.rev == rev
    assert group(room, a).done
    assert group(room, a).done_by == {a, b}


def test_three_person_group_needs_everyone() -> None:
    room, ids = make_room(3)
    room.set_group_size(3)
    matched(room, ids, ["ok", "help", "unsure"])
    assert len(room.groups) == 1
    for count, sid in enumerate(ids, start=1):
        assert not group(room, sid).done
        room.group_done(sid)
        assert room.checked_count(group(room, sid)) == count
    assert group(room, ids[0]).done


def test_a_lone_student_finishes_with_one_tap() -> None:
    room, ids = make_room(1)
    matched(room, ids, ["ok"])
    room.group_done(ids[0])
    assert room.groups[0].done


def test_help_call_stays_until_the_group_is_done() -> None:
    room, ids = make_room(2)
    matched(room, ids, ["ok", "help"])
    room.call_teacher(ids[1], True)
    room.group_done(ids[0])
    assert room.groups[0].help_called_at is not None
    room.group_done(ids[1])
    assert room.groups[0].help_called_at is None


def test_removing_the_last_unchecked_member_finishes_the_group() -> None:
    room, ids = make_room(3)
    room.set_group_size(3)
    matched(room, ids, ["ok", "help", "unsure"])
    a, b, c = ids
    room.call_teacher(a, True)
    room.group_done(a)
    room.group_done(b)
    remove(room, c)
    mg = group(room, a)
    assert mg.done
    assert mg.help_called_at is None
    g = teacher_view(room)["groups"][0]
    assert (g["checkedCount"], g["memberCount"]) == (2, 2)


def test_a_removed_member_drops_out_of_the_count() -> None:
    room, ids = make_room(3)
    room.set_group_size(3)
    matched(room, ids, ["ok", "help", "unsure"])
    a, b, c = ids
    room.group_done(c)
    remove(room, c)
    mg = group(room, a)
    assert c not in mg.done_by
    assert (room.checked_count(mg), len(room.active_members(mg))) == (0, 2)
    room.group_done(a)
    assert not mg.done
    room.group_done(b)
    assert mg.done


def test_a_removed_student_who_rejoins_cannot_reopen_a_done_group() -> None:
    room, ids = make_room(3)
    room.set_group_size(3)
    matched(room, ids, ["ok", "help", "unsure"])
    a, b, c = ids
    room.set_recheck(True)
    remove(room, c)
    room.group_done(a)
    room.group_done(b)
    assert group(room, a).done
    room.admit(c, "生徒2")  # same device rejoins: back in the room, still in the snapshot
    assert group(room, a).done  # latched
    assert not room.recheck_open(c)  # not answered this round, nor checked off
    room.group_done(c)
    assert room.recheck_open(c)


def test_class_wide_group_check_offs_are_individual_and_final() -> None:
    room, ids = make_room(3)
    room.set_recheck(True)
    matched(room, ids, ["help", "help", "help"])
    assert [mg.group.type for mg in room.groups] == ["all_help"]
    a, b, c = ids
    with pytest.raises(DomainError, match=ErrorCode.INVALID_STATE.value):
        room.recheck(a, "ok")
    room.group_done(a)
    # Own check-off is enough for the student's own もう一回チェック…
    room.recheck(a, "unsure")
    assert not room.recheck_open(b)
    # …and it is final (nobody waits on anybody here).
    rev = room.rev
    room.group_done(a, checked=False)
    assert room.rev == rev
    # The group itself is done only when everyone is.
    room.group_done(b)
    assert not room.groups[0].done
    assert teacher_view(room)["doneGroups"] == 0
    room.group_done(c)
    assert room.groups[0].done
    assert teacher_view(room)["doneGroups"] == 1


def test_recheck_opens_for_the_whole_group_only_when_done() -> None:
    room, ids = make_room(2)
    room.set_recheck(True)
    matched(room, ids, ["ok", "help"])
    a, b = ids
    room.group_done(a)
    assert not room.recheck_open(a)
    room.group_done(b)
    assert room.recheck_open(a)
    assert room.recheck_open(b)


def test_archive_counts_only_unanimously_done_groups() -> None:
    room, ids = make_room(4)
    matched(room, ids, ["ok", "help", "ok", "help"])
    first = ids[0]
    room.group_done(first)
    other = next(sid for sid in ids if sid not in room.mates_of(first))
    for sid in room.mates_of(other):
        room.group_done(sid)
    room.end()
    assert room.status == Status.ENDED
    assert room.history[0]["doneCount"] == 1


def test_rematch_and_next_round_start_check_offs_over() -> None:
    room, ids = make_room(2)
    matched(room, ids, ["ok", "help"])
    room.group_done(ids[0])
    room.match()
    assert all(not mg.done_by for mg in room.groups)
    info = student_view(room, ids[0])["matchInfo"]
    assert info is not None
    assert info["myChecked"] is False
    room.group_done(ids[0])
    room.next_round("連立方程式")
    room.answer(ids[0], "ok")
    room.answer(ids[1], "help")
    room.match()
    assert all(not mg.done_by for mg in room.groups)


def test_check_off_outside_matched_or_ungrouped_is_a_silent_no_op() -> None:
    room, ids = make_room(3)
    room.start("問1")
    room.answer(ids[0], "ok")
    room.answer(ids[1], "help")
    rev = room.rev
    room.group_done(ids[0])
    room.group_done(ids[0], checked=False)
    assert room.rev == rev
    room.match()
    rev = room.rev
    room.group_done(ids[2])  # did not answer → no group
    assert room.rev == rev
    remove(room, ids[2])
    with pytest.raises(DomainError, match=ErrorCode.REMOVED.value):
        room.group_done(ids[2])
