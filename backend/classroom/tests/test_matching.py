from __future__ import annotations

import json
import random
from pathlib import Path

import pytest

from classroom.matching import Group, Student, build_groups, shuffle

FIXTURES = Path(__file__).parent / "fixtures" / "matching_golden.json"


def people(prefix: str, n: int) -> list[Student]:
    return [Student(f"{prefix}{i + 1}", f"{prefix}{i + 1}") for i in range(n)]


def run(ok: int, unsure: int, help_: int) -> list[Group]:
    return build_groups(people("o", ok), people("u", unsure), people("h", help_))


def as_plain(groups: list[Group]) -> list[dict[str, object]]:
    return [
        {"type": g.type, "members": [[m.student_id, m.role] for m in g.members]} for g in groups
    ]


def test_empty() -> None:
    assert run(0, 0, 0) == []


@pytest.mark.parametrize(
    ("split", "expected_type", "expected_role"),
    [
        ((1, 0, 0), "share", "teach"),
        ((0, 1, 0), "share", "share"),
        ((0, 0, 1), "all_help", "learn"),
    ],
)
def test_single_answerer(
    split: tuple[int, int, int], expected_type: str, expected_role: str
) -> None:
    groups = run(*split)
    assert len(groups) == 1
    assert groups[0].type == expected_type
    assert [m.role for m in groups[0].members] == [expected_role]


def test_all_help_goes_to_teacher() -> None:
    groups = run(0, 0, 5)
    assert len(groups) == 1
    assert groups[0].type == "all_help"
    assert all(m.role == "learn" for m in groups[0].members)


def test_ok_help_one_to_one() -> None:
    groups = run(3, 0, 3)
    assert [g.type for g in groups] == ["teach_pair"] * 3
    for g in groups:
        assert [m.role for m in g.members] == ["teach", "learn"]


def test_ok_help_one_to_two_fills_in_creation_order() -> None:
    groups = run(3, 0, 5)
    assert [len(g.members) for g in groups] == [3, 3, 2]


def test_unsure_teaches_when_ok_runs_out() -> None:
    groups = run(1, 2, 4)
    # o1+h1, then h2 joins it (1:2), then u1+h3, u2+h4.
    assert as_plain(groups) == [
        {"type": "teach_pair", "members": [["o1", "teach"], ["h1", "learn"], ["h2", "learn"]]},
        {"type": "teach_pair", "members": [["u1", "teach"], ["h3", "learn"]]},
        {"type": "teach_pair", "members": [["u2", "teach"], ["h4", "learn"]]},
    ]


def test_leftover_help_goes_to_smallest_group() -> None:
    groups = run(1, 1, 5)
    # o1+h1+h2, u1+h3, then h4 → smallest (u1 group), h5 → smallest (tie → earliest).
    assert [len(g.members) for g in groups] == [4, 3]


def test_pool_remainder_one_joins_smallest_teach_group() -> None:
    groups = run(2, 0, 1)
    # o1+h1, pool = [o2] → joins as teach.
    assert as_plain(groups) == [
        {"type": "teach_pair", "members": [["o1", "teach"], ["h1", "learn"], ["o2", "teach"]]}
    ]
    groups = run(1, 1, 1)
    assert as_plain(groups)[0]["members"] == [["o1", "teach"], ["h1", "learn"], ["u1", "share"]]


def test_pool_remainder_three_makes_trio() -> None:
    groups = run(2, 1, 0)
    assert len(groups) == 1
    assert [m.student_id for m in groups[0].members] == ["o1", "u1", "o2"]
    groups = run(3, 2, 0)
    assert [len(g.members) for g in groups] == [2, 3]


def test_group_order_teach_then_share_then_all_help() -> None:
    groups = run(5, 0, 1)
    assert [g.type for g in groups] == ["teach_pair", "share", "share"]


def test_fifty_people() -> None:
    groups = run(20, 15, 15)
    assert sum(len(g.members) for g in groups) == 50


def test_pool_of_one_requires_teach_groups() -> None:
    """The JS ``smallest()`` would throw on an empty list; prove that branch is unreachable."""
    for total in range(2, 51):
        for ok in range(total + 1):
            for unsure in range(total - ok + 1):
                run(ok, unsure, total - ok - unsure)


def test_exhaustive_invariants() -> None:
    for total in range(51):
        for ok in range(total + 1):
            for unsure in range(total - ok + 1):
                help_ = total - ok - unsure
                groups = run(ok, unsure, help_)
                ids = [m.student_id for g in groups for m in g.members]
                assert len(ids) == total == len(set(ids))
                if total >= 2:
                    assert all(len(g.members) >= 2 for g in groups)
                for g in groups:
                    if g.type == "teach_pair":
                        roles = {m.role for m in g.members}
                        assert "teach" in roles
                        assert "learn" in roles


def test_golden_fixtures_match_prototype() -> None:
    data = json.loads(FIXTURES.read_text(encoding="utf-8"))
    assert len(data["cases"]) > 900
    for case in data["cases"]:
        got = as_plain(run(case["ok"], case["unsure"], case["help"]))
        assert got == case["groups"], (case["ok"], case["unsure"], case["help"])


def test_shuffle_is_fisher_yates_and_seedable() -> None:
    a = shuffle(list(range(20)), random.Random(7))
    b = shuffle(list(range(20)), random.Random(7))
    assert a == b
    assert sorted(a) == list(range(20))

    class Fixed(random.Random):
        def random(self) -> float:
            return 0.0  # j is always 0 → same swaps as JS with Math.random() === 0

    assert shuffle([1, 2, 3, 4], Fixed()) == [2, 3, 4, 1]
