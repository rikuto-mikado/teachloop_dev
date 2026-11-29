"""Behavior-identical port of ``buildGroups_`` / ``shuffle_`` from the prototype (demo.gs).

ok = can teach / unsure = mostly OK, wants to check / help = wants to be taught

1. Pair ok × help one-to-one.
2. Leftover help joins the ok groups as a second learner (1:2), in creation order.
3. Still leftover help pairs one-to-one with unsure (unsure teaches).
4. Still leftover help → the smallest teach group each (or, with no teach groups at
   all, one class-wide "all_help" group with the teacher).
5. Leftover ok / unsure are interleaved and paired up to check each other (a trio
   at the end when three remain).

No one is left alone unless there is exactly one answerer.
This module is pure: no I/O, randomness is injected.
"""

from __future__ import annotations

import random
from collections.abc import Sequence
from dataclasses import dataclass, field
from typing import Literal

from .protocol import GROUP_SIZE_MAX, GROUP_SIZE_MIN, GroupType, Role


@dataclass(frozen=True, slots=True)
class Student:
    student_id: str
    name: str


@dataclass(frozen=True, slots=True)
class Member:
    student_id: str
    name: str
    role: Role


@dataclass(slots=True)
class Group:
    type: GroupType
    members: list[Member] = field(default_factory=list)


def shuffle[T](items: list[T], rng: random.Random) -> list[T]:
    """In-place Fisher–Yates, identical in structure to the prototype's ``shuffle_``."""
    for i in range(len(items) - 1, 0, -1):
        j = int(rng.random() * (i + 1))
        items[i], items[j] = items[j], items[i]
    return items


def _as(student: Student, role: Role) -> Member:
    return Member(student_id=student.student_id, name=student.name, role=role)


def build_groups(
    ok_list: Sequence[Student],
    unsure_list: Sequence[Student],
    help_list: Sequence[Student],
) -> list[Group]:
    ok = list(ok_list)
    unsure = list(unsure_list)
    help_ = list(help_list)
    total = len(ok) + len(unsure) + len(help_)
    if total == 0:
        return []

    if total == 1:
        if ok:
            return [Group("share", [_as(ok[0], "teach")])]
        if unsure:
            return [Group("share", [_as(unsure[0], "share")])]
        return [Group("all_help", [_as(help_[0], "learn")])]

    teach_groups: list[Group] = []

    def smallest() -> Group:
        # JS: reduce((a, b) => (b.len < a.len ? b : a)) — ties keep the earliest group.
        best = teach_groups[0]
        for g in teach_groups[1:]:
            if len(g.members) < len(best.members):
                best = g
        return best

    # 1. ok × help, one-to-one
    while ok and help_:
        teach_groups.append(
            Group("teach_pair", [_as(ok.pop(0), "teach"), _as(help_.pop(0), "learn")])
        )

    # 2. leftover help joins the ok groups (1:2), in creation order, at most one each
    i = 0
    while help_ and i < len(teach_groups):
        teach_groups[i].members.append(_as(help_.pop(0), "learn"))
        i += 1

    # 3. leftover help pairs with unsure (unsure teaches)
    while unsure and help_:
        teach_groups.append(
            Group("teach_pair", [_as(unsure.pop(0), "teach"), _as(help_.pop(0), "learn")])
        )

    # 4. still leftover help
    extra_groups: list[Group] = []
    if help_:
        if not teach_groups:
            extra_groups.append(Group("all_help", [_as(s, "learn") for s in help_]))
            help_.clear()
        else:
            while help_:
                smallest().members.append(_as(help_.pop(0), "learn"))

    # 5. interleave leftover ok / unsure into groups that check each other
    pool: list[tuple[Student, Literal["ok", "unsure"]]] = []
    while ok or unsure:
        if ok:
            pool.append((ok.pop(0), "ok"))
        if unsure:
            pool.append((unsure.pop(0), "unsure"))

    share_groups: list[Group] = []
    if len(pool) == 1:
        # One person left over → join the smallest teach group.
        # (Reachable only when teach groups exist; see test_pool_of_one_requires_teach_groups.)
        student, kind = pool[0]
        smallest().members.append(_as(student, "teach" if kind == "ok" else "share"))
    elif len(pool) >= 2:
        i = 0
        while i < len(pool):
            size = 3 if len(pool) - i == 3 else 2
            share_groups.append(Group("share", [_as(s, "share") for s, _ in pool[i : i + size]]))
            if size == 3:
                break
            i += 2

    return teach_groups + share_groups + extra_groups


# ---------------------------------------------------------------------------
# Teacher-chosen group size (new; the default above stays the prototype's algorithm)
# ---------------------------------------------------------------------------


def build_sized_groups(
    ok_list: Sequence[Student],
    unsure_list: Sequence[Student],
    help_list: Sequence[Student],
    size: int,
) -> list[Group]:
    """Groups of about ``size`` people (sizes differ by at most one).

    Every group gets at least one "anchor" (ok, else unsure) so nobody who asked for
    help ends up in a group without someone to learn from:

    1. Group count = round(total / size), but never more than there are anchors.
    2. Anchors are dealt round-robin (ok first, so they spread evenly), then help is
       dealt to the currently smallest group (earliest on ties).
    3. Roles follow the prototype's spirit: with learners present, ok → teach,
       help → learn, unsure → share (or teach when the group has no ok);
       a group without learners checks together (everyone share).
    4. Teaching groups come first, then the checking groups (as in ``build_groups``).

    Falls back to ``build_groups`` when there is nothing to balance (≤ 2 answerers,
    or nobody who could teach: the class-wide group with the teacher).
    """
    if not GROUP_SIZE_MIN <= size <= GROUP_SIZE_MAX:
        raise ValueError(f"group size out of range: {size}")
    anchors = [*ok_list, *unsure_list]
    total = len(anchors) + len(help_list)
    if total <= 2 or not anchors:
        return build_groups(ok_list, unsure_list, help_list)

    count = max(1, min(round(total / size), len(anchors)))
    buckets: list[list[tuple[Student, str]]] = [[] for _ in range(count)]
    for index, student in enumerate(anchors):
        kind = "ok" if index < len(ok_list) else "unsure"
        buckets[index % count].append((student, kind))
    for student in help_list:
        smallest = min(range(count), key=lambda i: (len(buckets[i]), i))
        buckets[smallest].append((student, "help"))

    teach_groups: list[Group] = []
    share_groups: list[Group] = []
    for bucket in buckets:
        kinds = {kind for _, kind in bucket}
        if "help" in kinds:
            unsure_role: Role = "share" if "ok" in kinds else "teach"
            roles: dict[str, Role] = {"ok": "teach", "unsure": unsure_role, "help": "learn"}
            teach_groups.append(Group("teach_pair", [_as(s, roles[k]) for s, k in bucket]))
        else:
            share_groups.append(Group("share", [_as(s, "share") for s, _ in bucket]))
    return teach_groups + share_groups
