"""Teacher-chosen group size (CLAUDE.md §6.1)."""

from __future__ import annotations

import random

import pytest

from classroom import matching
from classroom.protocol import GROUP_SIZE_MAX, GROUP_SIZE_MIN, ErrorCode
from classroom.snapshots import teacher_view
from classroom.store import DomainError, Room


def people(prefix: str, n: int) -> list[matching.Student]:
    return [matching.Student(f"{prefix}{i}", f"{prefix}{i}") for i in range(n)]


SIZES = range(GROUP_SIZE_MIN, GROUP_SIZE_MAX + 1)


@pytest.mark.parametrize("size", SIZES)
def test_invariants_for_every_split_up_to_fifty(size: int) -> None:
    for total in range(51):
        for ok in range(total + 1):
            for unsure in range(total - ok + 1):
                help_ = total - ok - unsure
                groups = matching.build_sized_groups(
                    people("o", ok), people("u", unsure), people("h", help_), size
                )
                ids = [m.student_id for g in groups for m in g.members]
                assert sorted(ids) == sorted(
                    [f"o{i}" for i in range(ok)]
                    + [f"u{i}" for i in range(unsure)]
                    + [f"h{i}" for i in range(help_)]
                ), "everyone exactly once"
                if total >= 2:
                    assert all(len(g.members) >= 2 for g in groups), "nobody alone"
                for g in groups:
                    roles = {m.role for m in g.members}
                    if "learn" in roles and g.type != "all_help":
                        assert "teach" in roles, "learners always have a teacher"
                if ok + unsure > 0 and total > 2:
                    lengths = [len(g.members) for g in groups]
                    assert max(lengths) - min(lengths) <= 1, "balanced"


def test_fifty_students_in_groups_of_four() -> None:
    groups = matching.build_sized_groups(people("o", 20), people("u", 15), people("h", 15), 4)
    assert len(groups) == 12  # round(50 / 4)
    assert sorted({len(g.members) for g in groups}) == [4, 5]


def test_anchor_shortage_makes_fewer_bigger_groups() -> None:
    # 45 need help, 3 can teach: three groups of 16, each with a teacher.
    groups = matching.build_sized_groups(people("o", 3), [], people("h", 45), 4)
    assert [len(g.members) for g in groups] == [16, 16, 16]
    assert all(sum(m.role == "teach" for m in g.members) == 1 for g in groups)


def test_unsure_teaches_when_no_ok_in_the_group() -> None:
    groups = matching.build_sized_groups([], people("u", 2), people("h", 4), 3)
    assert {m.role for g in groups for m in g.members if m.student_id.startswith("u")} == {"teach"}


def test_falls_back_to_the_prototype_when_nobody_can_teach() -> None:
    groups = matching.build_sized_groups([], [], people("h", 6), 4)
    assert [g.type for g in groups] == ["all_help"]


def test_rejects_out_of_range_sizes() -> None:
    with pytest.raises(ValueError, match="group size out of range"):
        matching.build_sized_groups(people("o", 4), [], [], 2)


def test_room_setting_validates_survives_reset_and_applies_at_match() -> None:
    room = Room("123456", "t" * 43, rng=random.Random(1))
    for i in range(12):
        sid = f"student_{i:03d}"
        room.admit(sid, f"生徒{i}")
        room.connect(sid)
    assert teacher_view(room)["groupSize"] is None
    for bad in (2, 7, "4", True, 4.0):
        with pytest.raises(DomainError, match=ErrorCode.INVALID_INPUT.value):
            room.set_group_size(bad)
    room.set_group_size(4)
    room.reset()
    assert room.group_size == 4

    room.start("問題")
    for i, sid in enumerate(room.participants):
        room.answer(sid, ("ok", "unsure", "help")[i % 3])
    room.match()
    assert [len(g["members"]) for g in teacher_view(room)["groups"]] == [4, 4, 4]

    room.set_group_size(None)
    room.match()  # rematch: back to the prototype's pairs
    assert max(len(g["members"]) for g in teacher_view(room)["groups"]) <= 3


def test_sound_setting_reaches_students() -> None:
    room = Room("123456", "t" * 43)
    room.admit("student_001", "はな")
    from classroom.snapshots import student_view

    assert student_view(room, "student_001")["soundEnabled"] is True
    room.set_sound(False)
    assert student_view(room, "student_001")["soundEnabled"] is False
