"""Question plan, teaching timer and per-student records (new features, CLAUDE.md §5.8)."""

from __future__ import annotations

import random

import pytest

from classroom.protocol import PLAN_MAX_ITEMS, ErrorCode
from classroom.snapshots import student_view, teacher_view
from classroom.store import DomainError, Room


class Clock:
    def __init__(self) -> None:
        self.now = 1_000_000.0

    def __call__(self) -> float:
        return self.now


def make_room(n: int = 4, clock: Clock | None = None) -> tuple[Room, list[str]]:
    room = Room("123456", "t" * 43, clock=clock or Clock(), rng=random.Random(5))
    ids = []
    for i in range(n):
        sid = f"student_{i:03d}"
        room.admit(sid, f"生徒{i}")
        room.connect(sid)
        ids.append(sid)
    return room, ids


def answer_all(room: Room, ids: list[str]) -> None:
    for sid, choice in zip(ids, ["ok", "help", "unsure", "ok"] * 20, strict=False):
        room.answer(sid, choice)  # type: ignore[arg-type]


def raises(code: ErrorCode) -> pytest.RaisesExc[DomainError]:
    return pytest.raises(DomainError, match=code.value)


# ------------------------------------------------------------------ question plan


def test_plan_is_cleaned_and_empty_titles_dropped() -> None:
    room, _ = make_room()
    room.set_plan(
        [
            {"id": "a", "title": "  一次関数\n"},
            {"id": "b", "title": "   "},
            {"id": "c", "title": "Ｘ" * 60},
        ]
    )
    plan = teacher_view(room)["plan"]
    assert [p["id"] for p in plan] == ["a", "c"]
    assert plan[0]["title"] == "一次関数"
    assert plan[1]["title"] == "X" * 40
    assert all(p["usedInRound"] is None for p in plan)


@pytest.mark.parametrize(
    "items",
    [
        "nope",
        [{"id": "a", "title": "x"}, {"id": "a", "title": "y"}],
        [{"id": "bad id!", "title": "x"}],
        [{"title": "x"}],
        ["x"],
        [{"id": f"i{i}", "title": "x"} for i in range(PLAN_MAX_ITEMS + 1)],
    ],
)
def test_plan_rejects_bad_input_without_changing_anything(items: object) -> None:
    room, _ = make_room()
    room.set_plan([{"id": "keep", "title": "残る"}])
    with raises(ErrorCode.INVALID_INPUT):
        room.set_plan(items)
    assert [e.id for e in room.plan] == ["keep"]


def test_plan_is_private_to_the_teacher() -> None:
    room, ids = make_room()
    room.set_plan([{"id": "a", "title": "秘密の問題"}])
    assert "秘密の問題" not in str(student_view(room, ids[0]))


def test_asking_a_plan_item_marks_it_and_edits_keep_the_mark() -> None:
    room, ids = make_room()
    room.set_plan([{"id": "a", "title": "第一"}, {"id": "b", "title": "第二"}])
    room.start("第一（少し変えた）", "a")
    answer_all(room, ids)
    room.match()
    room.next_round("第二", "b")
    used = {p["id"]: p["usedInRound"] for p in teacher_view(room)["plan"]}
    assert used == {"a": 1, "b": 2}

    # The teacher reorders, renames and inserts while teaching: marks follow the ids.
    room.set_plan(
        [
            {"id": "new", "title": "追加した問題"},
            {"id": "b", "title": "第二（修正）"},
            {"id": "a", "title": "第一"},
        ]
    )
    plan = teacher_view(room)["plan"]
    assert [(p["id"], p["usedInRound"]) for p in plan] == [("new", None), ("b", 2), ("a", 1)]


def test_unknown_or_missing_plan_item_is_ignored() -> None:
    room, _ = make_room()
    room.set_plan([{"id": "a", "title": "第一"}])
    room.start("自由に入力した問題", "zzz")
    assert room.plan[0].used_in_round is None
    assert room.title == "自由に入力した問題"


def test_failed_start_does_not_mark_the_item() -> None:
    room, _ = make_room()
    room.set_plan([{"id": "a", "title": "第一"}])
    with raises(ErrorCode.INVALID_INPUT):
        room.start("   ", "a")
    assert room.plan[0].used_in_round is None


def test_reset_keeps_the_plan_but_unmarks_it() -> None:
    room, _ = make_room()
    room.set_plan([{"id": "a", "title": "第一"}])
    room.start("第一", "a")
    room.reset()
    assert [(e.id, e.used_in_round) for e in room.plan] == [("a", None)]


# ----------------------------------------------------------------------- timer


def test_timer_settings_survive_reset_and_validate() -> None:
    room, _ = make_room()
    room.set_timer_settings(True, 120)
    room.reset()
    assert teacher_view(room)["timerSettings"] == {"autoStart": True, "seconds": 120}
    for bad in (0, 10, 99999, True, "60", None):
        with raises(ErrorCode.INVALID_INPUT):
            room.set_timer_settings(True, bad)
    with raises(ErrorCode.INVALID_INPUT):
        room.set_timer_settings("yes", 60)


def test_auto_timer_starts_on_match_and_restarts_on_rematch() -> None:
    clock = Clock()
    room, ids = make_room(clock=clock)
    room.set_timer_settings(True, 180)
    room.start("問題")
    answer_all(room, ids)
    room.match()
    timer = teacher_view(room)["timer"]
    assert timer == {"endsAt": int(clock.now * 1000) + 180_000, "durationSec": 180}
    assert student_view(room, ids[0])["timer"] == timer

    clock.now += 100
    room.match()  # rematch: new groups get a fresh teaching time
    assert room.timer is not None
    assert room.timer.ends_at_ms == int(clock.now * 1000) + 180_000


def test_no_timer_without_auto_start_and_none_outside_matched() -> None:
    room, ids = make_room()
    room.start("問題")
    answer_all(room, ids)
    with raises(ErrorCode.INVALID_STATE):
        room.start_timer(60)
    room.match()
    assert teacher_view(room)["timer"] is None
    room.start_timer(60)
    assert teacher_view(room)["timer"] is not None
    room.next_round("次")
    assert teacher_view(room)["timer"] is None
    assert room.timer is None


def test_manual_timer_survives_rematch_when_not_automatic() -> None:
    room, ids = make_room()
    room.start("問題")
    answer_all(room, ids)
    room.match()
    room.start_timer(90)
    before = room.timer
    room.match()
    assert room.timer == before


def test_extend_adds_time_or_restarts_an_expired_timer() -> None:
    clock = Clock()
    room, ids = make_room(clock=clock)
    room.start("問題")
    answer_all(room, ids)
    room.match()
    with raises(ErrorCode.INVALID_STATE):
        room.extend_timer(60)
    room.start_timer(60)
    room.extend_timer(60)
    assert room.timer is not None
    assert (room.timer.ends_at_ms, room.timer.duration_sec) == (
        int(clock.now * 1000) + 120_000,
        120,
    )

    clock.now += 500  # long past the end
    room.extend_timer(60)
    assert (room.timer.ends_at_ms, room.timer.duration_sec) == (int(clock.now * 1000) + 60_000, 60)


def test_stop_and_end_clear_the_timer() -> None:
    room, ids = make_room()
    room.set_timer_settings(True, 60)
    room.start("問題")
    answer_all(room, ids)
    room.match()
    room.stop_timer()
    assert room.timer is None
    room.match()
    room.end()
    assert room.timer is None


# ------------------------------------------------------- records & per-student summary


def test_students_get_their_own_record_when_the_class_ends() -> None:
    room, ids = make_room(4)
    room.start("第一")
    answer_all(room, ids)
    room.match()
    room.next_round("第二")
    room.answer(ids[0], "help")
    assert student_view(room, ids[0])["record"] is None  # only once the class has ended
    room.end()

    record = student_view(room, ids[0])["record"]
    assert record is not None
    assert [(r["round"], r["title"], r["choice"]) for r in record] == [
        (1, "第一", "ok"),
        (2, "第二", "help"),
    ]
    first = record[0]
    assert first["groupNo"] is not None
    assert first["role"] == "teach"
    assert first["partners"], "partners are listed by name"
    assert record[1]["groupNo"] is None  # round 2 ended before matching

    # Only their own data: another student's record holds just their own answers.
    other = student_view(room, ids[3])["record"]
    assert other is not None
    assert [(r["round"], r["choice"]) for r in other] == [(1, "ok")]


def test_teacher_summary_has_a_row_per_student_aligned_with_rounds() -> None:
    room, ids = make_room(3)
    room.start("第一")
    room.answer(ids[0], "ok")
    room.answer(ids[1], "help")
    room.next_round("第二")
    room.answer(ids[1], "unsure")
    room.end()
    room.remove_participant(room.participants[ids[1]].public_id)

    summary = teacher_view(room)["summary"]
    assert summary is not None
    rows = {s["name"]: s["choices"] for s in summary["students"]}
    assert rows == {
        "生徒0": ["ok", None],
        "生徒2": [None, None],  # joined but never answered
        "生徒1": ["help", "unsure"],  # removed later: their answers still count
    }


def test_reset_and_restart_clear_records() -> None:
    room, ids = make_room(2)
    room.start("第一")
    answer_all(room, ids)
    room.end()
    room.reset()
    assert room.records == {}
    room.start("新しい授業")
    room.end()
    assert student_view(room, ids[0])["record"] == []


def test_archive_is_capped_oldest_first() -> None:
    from classroom.protocol import MAX_ARCHIVED_ROUNDS

    room, ids = make_room(2)
    room.start("第1問")
    for n in range(MAX_ARCHIVED_ROUNDS + 5):
        room.answer(ids[0], "ok")
        room.next_round(f"第{n + 2}問")
    assert len(room.history) == MAX_ARCHIVED_ROUNDS
    assert room.history[0]["round"] == 6
    assert len(room.records[ids[0]]) == MAX_ARCHIVED_ROUNDS
    assert ids[1] not in room.records  # never answered
