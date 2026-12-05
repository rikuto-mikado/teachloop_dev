"""もう一回チェック, 先生をよぶ and 同じペアをさける (new features, CLAUDE.md §5.9)."""

from __future__ import annotations

import random
import time
from itertools import combinations

import pytest

from classroom import matching
from classroom.protocol import GROUP_SIZE_MAX, GROUP_SIZE_MIN, Choice, ErrorCode, Status
from classroom.snapshots import student_view, teacher_view
from classroom.store import DomainError, Room


def check_invariants(
    groups: list[matching.Group],
    ok: list[matching.Student],
    unsure: list[matching.Student],
    help_: list[matching.Student],
) -> None:
    ids = sorted(m.student_id for g in groups for m in g.members)
    assert ids == sorted(s.student_id for s in [*ok, *unsure, *help_]), "everyone exactly once"
    if len(ids) >= 2:
        assert all(len(g.members) >= 2 for g in groups), "nobody alone"
    for g in groups:
        if g.type == "teach_pair":
            roles = {m.role for m in g.members}
            assert "teach" in roles
            assert "learn" in roles


class Clock:
    def __init__(self) -> None:
        self.now = 1_000_000.0

    def __call__(self) -> float:
        return self.now


def make_room(n: int = 4, seed: int = 5) -> tuple[Room, list[str], Clock]:
    clock = Clock()
    room = Room("123456", "t" * 43, clock=clock, rng=random.Random(seed))
    ids = []
    for i in range(n):
        sid = f"student_{i:03d}"
        room.admit(sid, f"生徒{i}")
        room.connect(sid)
        ids.append(sid)
    return room, ids, clock


def matched(room: Room, ids: list[str], choices: list[Choice]) -> None:
    room.start("一次関数")
    for sid, choice in zip(ids, choices, strict=True):
        room.answer(sid, choice)
    room.match()


def raises(code: ErrorCode) -> pytest.RaisesExc[DomainError]:
    return pytest.raises(DomainError, match=code.value)


def finish_group(room: Room, student_id: str) -> None:
    """教え合い完了 is unanimous: every member of the student's group checks off."""
    for sid in room.mates_of(student_id):
        room.group_done(sid)


# ------------------------------------------------------------------ もう一回チェック


def test_recheck_is_off_by_default_and_a_room_setting() -> None:
    room, ids, _ = make_room()
    assert teacher_view(room)["recheckEnabled"] is False
    assert student_view(room, ids[0])["recheckEnabled"] is False
    room.set_recheck(True)
    rev = room.rev
    room.set_recheck(True)  # no change → no new revision
    assert room.rev == rev
    room.reset()
    assert room.recheck_enabled is True  # survives resets like the other settings


def test_recheck_requires_setting_matched_and_a_finished_group() -> None:
    room, ids, _ = make_room()
    matched(room, ids, ["ok", "help", "ok", "help"])
    with raises(ErrorCode.INVALID_STATE):
        room.recheck(ids[1], "ok")  # setting off
    room.set_recheck(True)
    with raises(ErrorCode.INVALID_STATE):
        room.recheck(ids[1], "ok")  # group still teaching
    room.group_done(ids[1])
    with raises(ErrorCode.INVALID_STATE):
        room.recheck(ids[1], "ok")  # checked off, but the partner has not yet
    finish_group(room, ids[1])
    room.recheck(ids[1], "ok")
    assert student_view(room, ids[1])["myRecheck"] == "ok"
    room.recheck(ids[1], "unsure")  # changing it overwrites
    assert student_view(room, ids[1])["myRecheck"] == "unsure"


def test_recheck_rejected_outside_matched() -> None:
    room, ids, _ = make_room()
    room.set_recheck(True)
    room.start("問1")
    room.answer(ids[0], "help")
    with raises(ErrorCode.INVALID_STATE):
        room.recheck(ids[0], "ok")


def test_recheck_is_private_to_the_student_and_visible_to_the_teacher() -> None:
    room, ids, _ = make_room(2)
    room.set_recheck(True)
    matched(room, ids, ["ok", "help"])
    finish_group(room, ids[0])
    room.recheck(ids[1], "ok")
    assert student_view(room, ids[0])["myRecheck"] is None
    assert "recheck" not in str(student_view(room, ids[0])["matchInfo"])
    members = teacher_view(room)["groups"][0]["members"]
    assert {m["name"]: m["recheck"] for m in members} == {"生徒0": None, "生徒1": "ok"}


def test_rematch_clears_rechecks() -> None:
    room, ids, _ = make_room()
    room.set_recheck(True)
    matched(room, ids, ["ok", "help", "ok", "help"])
    finish_group(room, ids[1])
    room.recheck(ids[1], "ok")
    room.match()
    assert all(m["recheck"] is None for g in teacher_view(room)["groups"] for m in g["members"])
    assert student_view(room, ids[1])["myRecheck"] is None


def test_recheck_summary_counts_improvement_of_those_not_ok_first() -> None:
    room, ids, _ = make_room(6)
    room.set_recheck(True)
    matched(room, ids, ["ok", "help", "help", "unsure", "unsure", "ok"])
    for sid in ids:
        room.group_done(sid)
    room.recheck(ids[0], "ok")  # ok → ok: not counted in couldImprove
    room.recheck(ids[1], "ok")  # help → ok: improved
    room.recheck(ids[2], "help")  # help → help: not improved
    room.recheck(ids[3], "ok")  # unsure → ok: improved
    room.recheck(ids[4], "help")  # unsure → help: went down
    room.end()
    summary = teacher_view(room)["summary"]
    assert summary is not None
    first = summary["rounds"][0]
    assert (first["rechecked"], first["couldImprove"], first["improved"]) == (5, 4, 2)
    rows = {s["name"]: (s["choices"][0], s["rechecks"][0]) for s in summary["students"]}
    assert rows["生徒1"] == ("help", "ok")
    assert rows["生徒5"] == ("ok", None)
    record = student_view(room, ids[1])["record"]
    assert record is not None
    assert record[0]["recheck"] == "ok"


# ------------------------------------------------------------------ 先生をよぶ


def test_help_call_is_shared_by_the_group_and_ordered_by_time() -> None:
    room, ids, clock = make_room()
    matched(room, ids, ["ok", "help", "ok", "help"])
    first = ids[1]
    room.call_teacher(first, True)
    called_at = teacher_view(room)["groups"]
    group_no, _ = room.group_of(first) or (0, None)
    assert called_at[group_no - 1]["helpCalledAt"] == int(clock.now * 1000)
    mate = next(sid for sid in room.mates_of(first) if sid != first)
    info = student_view(room, mate)["matchInfo"]
    assert info is not None
    assert info["helpCalledAt"] == int(clock.now * 1000)
    # A second tap from the group keeps the original time (order of arrival).
    clock.now += 30
    room.call_teacher(mate, True)
    assert teacher_view(room)["groups"][group_no - 1]["helpCalledAt"] == int(
        (clock.now - 30) * 1000
    )
    other = next(sid for sid in ids if sid not in room.mates_of(first))
    info = student_view(room, other)["matchInfo"]
    assert info is not None
    assert info["helpCalledAt"] is None


def test_help_call_can_be_cancelled_and_resolved() -> None:
    room, ids, _ = make_room(2)
    matched(room, ids, ["ok", "help"])
    room.call_teacher(ids[0], True)
    room.call_teacher(ids[1], False)
    assert teacher_view(room)["groups"][0]["helpCalledAt"] is None
    room.call_teacher(ids[0], True)
    room.resolve_help(1)
    assert teacher_view(room)["groups"][0]["helpCalledAt"] is None
    rev = room.rev
    room.resolve_help(1)  # already resolved: no-op
    assert room.rev == rev
    with raises(ErrorCode.INVALID_INPUT):
        room.resolve_help(9)


def test_help_call_cleared_by_group_done_and_new_groups() -> None:
    room, ids, _ = make_room(2)
    matched(room, ids, ["ok", "help"])
    room.call_teacher(ids[0], True)
    room.group_done(ids[1])
    # One check-off is not the end of teaching: the partner may still need the teacher.
    assert teacher_view(room)["groups"][0]["helpCalledAt"] is not None
    room.group_done(ids[0])
    assert teacher_view(room)["groups"][0]["helpCalledAt"] is None
    room.call_teacher(ids[0], True)
    room.match()  # rematch → fresh groups
    assert teacher_view(room)["groups"][0]["helpCalledAt"] is None


def test_help_call_only_while_matched_and_in_a_group() -> None:
    room, ids, _ = make_room(3)
    room.start("問1")
    room.answer(ids[0], "help")
    with raises(ErrorCode.INVALID_STATE):
        room.call_teacher(ids[0], True)
    room.match()
    with raises(ErrorCode.INVALID_STATE):
        room.call_teacher(ids[2], True)  # did not answer → no group
    room.call_teacher(ids[0], True)  # a lone student can call too
    assert teacher_view(room)["groups"][0]["helpCalledAt"] is not None
    room.next_round("問2")
    with raises(ErrorCode.INVALID_STATE):
        room.resolve_help(1)


# ------------------------------------------------------------------ 同じペアをさける


def meetings(room: Room) -> set[frozenset[str]]:
    return {key for mg in room.groups for key in matching.pair_keys(mg.group)}


def run_rounds(room: Room, ids: list[str], rounds: int, choices: list[Choice]) -> list[int]:
    """Plays ``rounds`` rounds; returns how many repeated pairs each matching produced."""
    room.start("問1")
    repeats: list[int] = []
    seen: dict[frozenset[str], int] = {}
    for r in range(rounds):
        if r > 0:
            room.next_round(f"問{r + 1}")
        for sid, choice in zip(ids, choices, strict=True):
            room.answer(sid, choice)
        room.match()
        repeats.append(sum(seen.get(key, 0) for key in meetings(room)))
        for key in meetings(room):
            seen[key] = seen.get(key, 0) + 1
    return repeats


def test_avoid_repeat_off_by_default_and_host_only() -> None:
    room, ids, _ = make_room()
    assert teacher_view(room)["avoidRepeat"] is False
    room.set_avoid_repeat(True)
    assert "avoidRepeat" not in student_view(room, ids[0])
    room.reset()
    assert room.avoid_repeat is True


def test_avoid_repeat_off_matches_exactly_like_before() -> None:
    """With the option off, the rng is consumed exactly as before (prototype behavior)."""
    choices: list[Choice] = ["ok", "help", "unsure", "ok", "help", "unsure", "ok", "help"]
    room_a, ids_a, _ = make_room(8, seed=11)
    room_b, ids_b, _ = make_room(8, seed=11)
    room_b.set_avoid_repeat(False)
    run_rounds(room_a, ids_a, 3, choices)
    run_rounds(room_b, ids_b, 3, choices)
    assert meetings(room_a) == meetings(room_b)


def test_avoid_repeat_finds_new_partners_when_possible() -> None:
    choices: list[Choice] = ["ok", "help"] * 6  # 12 students → 6 pairs per round
    room, ids, _ = make_room(12, seed=3)
    room.set_avoid_repeat(True)
    repeats = run_rounds(room, ids, 5, choices)
    assert repeats == [0, 0, 0, 0, 0]


def test_avoid_repeat_does_better_than_chance() -> None:
    choices: list[Choice] = ["ok", "help", "unsure", "help", "ok", "unsure"] * 3
    plain_total = avoid_total = 0
    for seed in range(8):
        plain, ids, _ = make_room(18, seed=seed)
        plain_total += sum(run_rounds(plain, ids, 6, choices))
        avoid, ids, _ = make_room(18, seed=seed)
        avoid.set_avoid_repeat(True)
        avoid_total += sum(run_rounds(avoid, ids, 6, choices))
    assert avoid_total < plain_total / 3


def test_rematch_avoids_the_current_partners() -> None:
    room, ids, _ = make_room(8, seed=2)
    room.set_avoid_repeat(True)
    room.start("問1")
    for sid, choice in zip(ids, ["ok", "help"] * 4, strict=True):
        room.answer(sid, choice)  # type: ignore[arg-type]
    room.match()
    before = meetings(room)
    room.match()
    assert not before & meetings(room)


def test_reset_and_start_forget_who_met() -> None:
    room, ids, _ = make_room(4)
    room.set_avoid_repeat(True)
    run_rounds(room, ids, 2, ["ok", "help", "ok", "help"])
    room.end()
    assert room.met
    room.reset()
    assert room.met == {}
    assert room.status == Status.WAITING


@pytest.mark.parametrize("size", [None, *range(GROUP_SIZE_MIN, GROUP_SIZE_MAX + 1)])
def test_avoid_repeat_keeps_every_grouping_invariant(size: int | None) -> None:
    """Every split of 0–24 answerers, with a dense history: still valid groupings."""
    rng = random.Random(1)

    def build(
        ok: list[matching.Student], unsure: list[matching.Student], help_: list[matching.Student]
    ) -> list[matching.Group]:
        if size is None:
            return matching.build_groups(ok, unsure, help_)
        return matching.build_sized_groups(ok, unsure, help_, size)

    for total in range(25):
        for n_ok in range(total + 1):
            for n_unsure in range(total - n_ok + 1):
                students = [matching.Student(f"s{i}", f"n{i}") for i in range(total)]
                ok = students[:n_ok]
                unsure = students[n_ok : n_ok + n_unsure]
                help_ = students[n_ok + n_unsure :]
                met = {frozenset(p): 1 for p in combinations([s.student_id for s in ok], 2)}
                groups = matching.build_avoiding_repeats(ok, unsure, help_, build, met, rng, 4)
                check_invariants(groups, ok, unsure, help_)


def test_avoid_repeat_search_is_fast_enough_for_fifty() -> None:
    """The search runs inside the room lock: keep it well under a frame budget × a few."""
    students = [matching.Student(f"s{i:02d}", f"n{i}") for i in range(50)]
    ok, unsure, help_ = students[:20], students[20:30], students[30:]
    # A history where everyone met many people: the search never ends early.
    met = {frozenset(p): 1 for p in combinations([s.student_id for s in students], 2)}
    started = time.perf_counter()
    matching.build_avoiding_repeats(ok, unsure, help_, matching.build_groups, met, random.Random(0))
    assert time.perf_counter() - started < 0.5


# ------------------------------------------------------------------ queue & last question


def test_help_calls_form_a_queue_students_can_see() -> None:
    room, ids, clock = make_room(6)
    matched(room, ids, ["ok", "help", "ok", "help", "ok", "help"])
    callers = []
    for group_no in (3, 1, 2):
        sid = next(iter(room.group_member_ids(group_no) or ()))
        room.call_teacher(sid, True)
        callers.append((group_no, sid))
        clock.now += 10
    assert room.help_order() == {3: 1, 1: 2, 2: 3}
    info = student_view(room, callers[1][1])["matchInfo"]
    assert info is not None
    assert info["helpOrder"] == 2
    room.resolve_help(3)  # the first one is served: everyone moves up
    assert room.help_order() == {1: 1, 2: 2}
    info = student_view(room, callers[2][1])["matchInfo"]
    assert info is not None
    assert info["helpOrder"] == 2


def test_last_question_recheck_stays_open_after_the_class_ends() -> None:
    room, ids, _ = make_room(4)
    room.set_recheck(True)
    matched(room, ids, ["ok", "help", "ok", "help"])
    room.end()  # ended right after teaching: nobody pressed 完了 or answered
    view = student_view(room, ids[1])
    assert view["finalRecheck"] == {"title": "一次関数", "choice": "help"}
    assert view["myRecheck"] is None
    summary = teacher_view(room)["summary"]
    assert summary is not None
    assert summary["openRecheck"] == {"title": "一次関数", "asked": 4, "answered": 0}

    room.recheck(ids[1], "ok")
    room.recheck(ids[3], "help")
    room.recheck(ids[0], "ok")
    summary = teacher_view(room)["summary"]
    assert summary is not None
    first = summary["rounds"][0]
    assert (first["rechecked"], first["couldImprove"], first["improved"]) == (3, 2, 1)
    assert summary["openRecheck"] == {"title": "一次関数", "asked": 4, "answered": 3}
    assert student_view(room, ids[1])["myRecheck"] == "ok"
    record = student_view(room, ids[1])["record"]
    assert record is not None
    assert record[0]["recheck"] == "ok"
    rows = {s["name"]: s["rechecks"][0] for s in summary["students"]}
    assert rows["生徒1"] == "ok"


def test_final_recheck_only_for_grouped_students_of_the_last_question() -> None:
    room, ids, _ = make_room(4)
    room.set_recheck(True)
    room.start("問1")
    room.answer(ids[0], "ok")
    room.answer(ids[1], "help")
    room.match()
    room.next_round("問2")
    room.answer(ids[2], "help")
    room.end()  # ended while answering the second question: no teaching happened
    assert student_view(room, ids[0])["finalRecheck"] is None
    assert student_view(room, ids[2])["finalRecheck"] is None
    summary = teacher_view(room)["summary"]
    assert summary is not None
    assert summary["openRecheck"] is None
    with raises(ErrorCode.INVALID_STATE):
        room.recheck(ids[0], "ok")


def test_final_recheck_closes_with_reset_and_needs_the_setting() -> None:
    room, ids, _ = make_room(2)
    room.set_recheck(True)
    matched(room, ids, ["ok", "help"])
    room.end()
    room.set_recheck(False)
    assert student_view(room, ids[1])["finalRecheck"] is None
    room.set_recheck(True)
    room.reset()
    assert room.final_recheck_round is None
    assert student_view(room, ids[1])["finalRecheck"] is None
