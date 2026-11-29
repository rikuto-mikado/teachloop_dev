"""In-memory room state (no database, single process — CLAUDE.md §0, §3.3).

``Room`` methods are synchronous and never await, so each call is atomic on the
event loop. Callers still wrap mutations in ``room.lock`` so that a future
``await`` inside a mutation can never interleave with another one.
"""

from __future__ import annotations

import asyncio
import hmac
import random
import secrets
import time
from collections.abc import Callable
from dataclasses import dataclass, field

from . import matching
from .protocol import (
    CHAT_MAX_MESSAGES,
    ERROR_MESSAGES,
    GROUP_SIZE_MAX,
    GROUP_SIZE_MIN,
    MATCH_BURST,
    MATCH_BURST_SECONDS,
    MAX_ARCHIVED_ROUNDS,
    MAX_PARTICIPANTS,
    MAX_ROOMS,
    PLAN_MAX_ITEMS,
    ROOM_TTL_SECONDS,
    TIMER_DEFAULT_SECONDS,
    TIMER_MAX_SECONDS,
    TIMER_MIN_SECONDS,
    Choice,
    ErrorCode,
    GroupType,
    Role,
    RoundSummary,
    Status,
)
from .ratelimit import TokenBucket
from .validators import clean_chat, clean_name, clean_title, is_plan_item_id


class DomainError(Exception):
    """An expected, user-facing failure. ``message`` is Japanese display text."""

    def __init__(self, code: ErrorCode, message: str | None = None) -> None:
        self.code = code
        self.message = message or ERROR_MESSAGES[code]
        super().__init__(f"{code}: {self.message}")


@dataclass(slots=True)
class Participant:
    student_id: str
    public_id: str  # opaque id shown to the host; studentId itself is a credential
    name: str
    joined_at: float
    connections: int = 0

    @property
    def online(self) -> bool:
        return self.connections > 0


@dataclass(slots=True)
class Answer:
    student_id: str
    name: str
    choice: Choice
    # もう一回チェック: the student's understanding after teaching (MATCHED, group done).
    recheck: Choice | None = None


@dataclass(slots=True)
class ChatMessage:
    id: int
    author_id: str | None  # None = the teacher
    name: str
    text: str
    at: int  # epoch ms
    deleted: bool = False


@dataclass(slots=True)
class MatchedGroup:
    group: matching.Group
    done: bool = False
    # Ephemeral group chat: lives exactly as long as this group (gone on rematch,
    # next round, end and reset).
    messages: list[ChatMessage] = field(default_factory=list)
    next_message_id: int = 1
    # 先生をよぶ: when the group called the teacher (epoch ms); None = no open call.
    help_called_at: int | None = None

    @property
    def message_count(self) -> int:
        return sum(1 for m in self.messages if not m.deleted)

    def append(self, author_id: str | None, name: str, text: str, at: int) -> ChatMessage:
        message = ChatMessage(self.next_message_id, author_id, name, text, at)
        self.next_message_id += 1
        self.messages.append(message)
        del self.messages[:-CHAT_MAX_MESSAGES]
        return message


@dataclass(slots=True)
class PlanEntry:
    """One question the teacher prepared. ``used_in_round`` is set when it is asked."""

    id: str
    title: str
    used_in_round: int | None = None


@dataclass(slots=True)
class RunningTimer:
    ends_at_ms: int  # epoch ms, server clock
    duration_sec: int  # including extensions


@dataclass(slots=True)
class RecordEntry:
    """One archived round for one student (their own answer, group and partners)."""

    round: int
    title: str
    name: str
    choice: Choice
    group_no: int | None
    group_type: GroupType | None
    role: Role | None
    partners: list[str]
    recheck: Choice | None = None


# Understanding order, for "did it go up after teaching?".
_RANK: dict[Choice, int] = {"help": 0, "unsure": 1, "ok": 2}

TIMER_EXTEND_MAX_SECONDS = 10 * 60
TIMER_NOT_NOW_MESSAGE = "タイマーは教え合いのあいだだけ使えます。"
PLAN_TOO_LONG_MESSAGE = f"問題リストは{PLAN_MAX_ITEMS}問までです。"


def _seconds(value: object, low: int, high: int) -> int:
    if isinstance(value, bool) or not isinstance(value, int) or not low <= value <= high:
        raise DomainError(ErrorCode.INVALID_INPUT, "時間の指定が正しくありません。")
    return value


CHAT_OFF_MESSAGE = "チャットは今オフになっています。"
CHAT_NOT_NOW_MESSAGE = "チャットは教え合いのあいだだけ使えます。"
HELP_CALL_NOT_NOW_MESSAGE = "先生をよべるのは教え合いのあいだだけです。"
RECHECK_OFF_MESSAGE = "もう一回チェックは今オフになっています。"
RECHECK_NOT_NOW_MESSAGE = "もう一回チェックは、教え合いが終わってから答えてね。"


def default_title(round_no: int) -> str:
    return f"第{round_no}問"


TITLE_REQUIRED_MESSAGE = "問題名を入力してください。"


def _require_title(raw_title: object) -> str:
    """legacy: the prototype fell back to 第N問 for an empty title. Titles are now required
    so a question is never started by accident (CLAUDE.md §5.6)."""
    title = clean_title(raw_title)
    if not title:
        raise DomainError(ErrorCode.INVALID_INPUT, TITLE_REQUIRED_MESSAGE)
    return title


class Room:
    def __init__(
        self,
        code: str,
        host_token: str,
        clock: Callable[[], float] = time.time,
        rng: random.Random | None = None,
    ) -> None:
        self.code = code
        self.host_token = host_token
        self._clock = clock
        self._rng = rng or random.SystemRandom()
        self.lock = asyncio.Lock()
        self.created_at = clock()
        self.last_activity = self.created_at
        self.rev = 0

        self.round = 1
        self.status = Status.WAITING
        self.title = default_title(1)
        self.is_locked = False
        self.chat_enabled = False  # a room setting: survives rounds and resets
        self.participants: dict[str, Participant] = {}  # insertion order = join order
        self.answers: dict[str, Answer] = {}  # insertion order = first answer order
        self.groups: list[MatchedGroup] = []
        self.history: list[RoundSummary] = []
        # Students dropped by a reset while disconnected (e.g. a sleeping phone). They were
        # admitted before, so the lock must not shut them out of their own class.
        self._dropped_by_reset: set[str] = set()
        # Room settings: survive rounds and resets.
        self.plan: list[PlanEntry] = []
        self.group_size: int | None = None  # None = automatic (prototype algorithm)
        self.sound_enabled = True  # sound effects on students' devices
        self.timer_auto_start = False
        self.timer_seconds = TIMER_DEFAULT_SECONDS
        self.recheck_enabled = False  # もう一回チェック after teaching (opt-in)
        self.avoid_repeat = False  # prefer new partners when matching (opt-in)
        # How often each pair of students worked together in this session's archived
        # rounds (for avoid_repeat). Cleared with the session (start / reset).
        self.met: dict[matching.PairKey, int] = {}
        # The round whose もう一回チェック stays open after ENDED: a class usually ends right
        # after the last question's teaching, before anyone could answer it.
        self.final_recheck_round: int | None = None
        # Checked by the consumer before host.match (the store itself stays unthrottled).
        self.match_bucket = TokenBucket(MATCH_BURST, MATCH_BURST_SECONDS, time.monotonic)
        # The teaching timer of the current groups (MATCHED only).
        self.timer: RunningTimer | None = None
        # Per-student archive of the current session (for downloads). Keyed by studentId.
        self.records: dict[str, list[RecordEntry]] = {}

    # ------------------------------------------------------------------ helpers

    def _changed(self) -> None:
        self.rev += 1
        self.touch()

    def touch(self) -> None:
        self.last_activity = self._clock()

    def is_expired(self, now: float) -> bool:
        return now - self.last_activity > ROOM_TTL_SECONDS

    def check_host(self, token: object) -> bool:
        if not isinstance(token, str):
            return False
        return hmac.compare_digest(token.encode(), self.host_token.encode())

    @property
    def total_joined(self) -> int:
        # Same formula as the prototype.
        return max(len(self.participants), len(self.answers))

    @property
    def total_answered(self) -> int:
        return len(self.answers)

    def group_of(self, student_id: str) -> tuple[int, MatchedGroup] | None:
        for index, mg in enumerate(self.groups):
            if any(m.student_id == student_id for m in mg.group.members):
                return index + 1, mg
        return None

    def mates_of(self, student_id: str) -> frozenset[str]:
        """studentIds of the caller's group (incl. the caller); just the caller when ungrouped."""
        found = self.group_of(student_id)
        if found is None:
            return frozenset((student_id,))
        return frozenset(m.student_id for m in found[1].group.members)

    def help_order(self) -> dict[int, int]:
        """groupNo → place in the teacher's queue (1 = next), oldest call first."""
        calling = sorted(
            (mg.help_called_at, index + 1)
            for index, mg in enumerate(self.groups)
            if mg.help_called_at is not None
        )
        return {group_no: place for place, (_, group_no) in enumerate(calling, start=1)}

    def final_recheck_entry(self, student_id: str) -> RecordEntry | None:
        """This student's record of the last question, if its もう一回チェック is still open."""
        if (
            self.status != Status.ENDED
            or not self.recheck_enabled
            or self.final_recheck_round is None
        ):
            return None
        for entry in self.records.get(student_id, []):
            if entry.round == self.final_recheck_round and entry.group_no is not None:
                return entry
        return None

    def group_member_ids(self, group_no: object) -> frozenset[str] | None:
        if isinstance(group_no, bool) or not isinstance(group_no, int):
            return None
        if not 1 <= group_no <= len(self.groups):
            return None
        return frozenset(m.student_id for m in self.groups[group_no - 1].group.members)

    # ------------------------------------------------------------- admission

    def admit(self, student_id: str, raw_name: object) -> Participant:
        """Register (or re-register) a student. Atomic admission rules (CLAUDE.md §4)."""
        name = clean_name(raw_name)
        existing = self.participants.get(student_id)
        if existing is not None:
            # 1. Already registered → always admitted (name refreshed).
            if name and name != existing.name:
                self._apply_rename(existing, name)
            self._changed()
            return existing
        if not name:
            raise DomainError(ErrorCode.INVALID_INPUT, "名前を入力してください。")
        if self.is_locked and student_id not in self._dropped_by_reset:
            raise DomainError(ErrorCode.ROOM_LOCKED)
        if len(self.participants) >= MAX_PARTICIPANTS:
            raise DomainError(ErrorCode.ROOM_FULL)
        self._dropped_by_reset.discard(student_id)
        participant = Participant(
            student_id=student_id,
            public_id=secrets.token_hex(6),
            name=name,
            joined_at=self._clock(),
        )
        self.participants[student_id] = participant
        self._changed()
        return participant

    def can_admit_new(self) -> ErrorCode | None:
        if self.is_locked:
            return ErrorCode.ROOM_LOCKED
        if len(self.participants) >= MAX_PARTICIPANTS:
            return ErrorCode.ROOM_FULL
        return None

    def connect(self, student_id: str) -> None:
        participant = self.participants.get(student_id)
        if participant is not None:
            participant.connections += 1
            self._changed()

    def disconnect(self, student_id: str) -> None:
        participant = self.participants.get(student_id)
        if participant is not None and participant.connections > 0:
            participant.connections -= 1
            self._changed()

    def rename(self, student_id: str, raw_name: object) -> None:
        participant = self._require_participant(student_id)
        name = clean_name(raw_name)
        if not name:
            raise DomainError(ErrorCode.INVALID_INPUT, "名前を入力してください。")
        if name != participant.name:
            self._apply_rename(participant, name)
            self._changed()

    def _apply_rename(self, participant: Participant, name: str) -> None:
        participant.name = name
        answer = self.answers.get(participant.student_id)
        if answer is not None:
            answer.name = name
        for mg in self.groups:
            for message in mg.messages:
                if message.author_id == participant.student_id:
                    message.name = name
            mg.group.members = [
                matching.Member(m.student_id, name, m.role)
                if m.student_id == participant.student_id
                else m
                for m in mg.group.members
            ]

    def _chat_group(self, group_no: object) -> MatchedGroup:
        return self._matched_group(group_no, CHAT_NOT_NOW_MESSAGE)

    def _matched_group(self, group_no: object, not_now_message: str) -> MatchedGroup:
        if self.status != Status.MATCHED:
            raise DomainError(ErrorCode.INVALID_STATE, not_now_message)
        if isinstance(group_no, bool) or not isinstance(group_no, int):
            raise DomainError(ErrorCode.INVALID_INPUT)
        if not 1 <= group_no <= len(self.groups):
            raise DomainError(ErrorCode.INVALID_INPUT, "そのグループは見つかりませんでした。")
        return self.groups[group_no - 1]

    def _now_ms(self) -> int:
        return int(self._clock() * 1000)

    def _require_participant(self, student_id: str) -> Participant:
        participant = self.participants.get(student_id)
        if participant is None:
            raise DomainError(ErrorCode.REMOVED)
        return participant

    # ------------------------------------------------------------- host actions

    def set_chat(self, enabled: bool) -> None:
        if self.chat_enabled != enabled:
            self.chat_enabled = enabled
            self._changed()

    def teacher_chat(self, group_no: object, raw_text: object) -> None:
        if not self.chat_enabled:
            raise DomainError(ErrorCode.INVALID_STATE, CHAT_OFF_MESSAGE)
        mg = self._chat_group(group_no)
        text = clean_chat(raw_text)
        if not text:
            raise DomainError(ErrorCode.INVALID_INPUT, "メッセージを入力してください。")
        mg.append(None, "先生", text, self._now_ms())
        self._changed()

    def delete_chat_message(self, group_no: object, message_id: object) -> None:
        mg = self._chat_group(group_no)
        for message in mg.messages:
            if message.id == message_id and not isinstance(message_id, bool):
                if not message.deleted:
                    message.deleted = True
                    message.text = ""
                    self._changed()
                return
        raise DomainError(ErrorCode.INVALID_INPUT, "そのメッセージは見つかりませんでした。")

    def set_plan(self, raw_items: object) -> None:
        """Replace the question plan. Items keep their "asked" mark by id; empty titles drop."""
        if not isinstance(raw_items, list):
            raise DomainError(ErrorCode.INVALID_INPUT)
        if len(raw_items) > PLAN_MAX_ITEMS:
            raise DomainError(ErrorCode.INVALID_INPUT, PLAN_TOO_LONG_MESSAGE)
        previous = {entry.id: entry for entry in self.plan}
        plan: list[PlanEntry] = []
        for raw in raw_items:
            if not isinstance(raw, dict):
                raise DomainError(ErrorCode.INVALID_INPUT)
            item_id = raw.get("id")
            if not is_plan_item_id(item_id) or any(e.id == item_id for e in plan):
                raise DomainError(ErrorCode.INVALID_INPUT)
            assert isinstance(item_id, str)  # noqa: S101 - narrowed by is_plan_item_id
            title = clean_title(raw.get("title"))
            if not title:
                continue
            old = previous.get(item_id)
            plan.append(PlanEntry(item_id, title, old.used_in_round if old else None))
        if plan != self.plan:
            self.plan = plan
            self._changed()

    def _mark_plan_item(self, plan_item_id: object) -> None:
        for entry in self.plan:
            if entry.id == plan_item_id:
                entry.used_in_round = self.round
                return

    def set_group_size(self, size: object) -> None:
        if size is not None and (
            isinstance(size, bool)
            or not isinstance(size, int)
            or not GROUP_SIZE_MIN <= size <= GROUP_SIZE_MAX
        ):
            raise DomainError(ErrorCode.INVALID_INPUT, "グループの人数が正しくありません。")
        if size != self.group_size:
            self.group_size = size
            self._changed()

    def set_recheck(self, enabled: bool) -> None:
        if self.recheck_enabled != enabled:
            self.recheck_enabled = enabled
            self._changed()

    def set_avoid_repeat(self, enabled: bool) -> None:
        if self.avoid_repeat != enabled:
            self.avoid_repeat = enabled
            self._changed()

    def resolve_help(self, group_no: object) -> None:
        """The teacher answered a group's call (先生をよぶ). Resolving twice is a no-op."""
        mg = self._matched_group(group_no, HELP_CALL_NOT_NOW_MESSAGE)
        if mg.help_called_at is not None:
            mg.help_called_at = None
            self._changed()

    def set_sound(self, enabled: bool) -> None:
        if self.sound_enabled != enabled:
            self.sound_enabled = enabled
            self._changed()

    def set_timer_settings(self, auto_start: object, seconds: object) -> None:
        if not isinstance(auto_start, bool):
            raise DomainError(ErrorCode.INVALID_INPUT)
        secs = _seconds(seconds, TIMER_MIN_SECONDS, TIMER_MAX_SECONDS)
        if (auto_start, secs) != (self.timer_auto_start, self.timer_seconds):
            self.timer_auto_start = auto_start
            self.timer_seconds = secs
            self._changed()

    def start_timer(self, seconds: object) -> None:
        if self.status != Status.MATCHED:
            raise DomainError(ErrorCode.INVALID_STATE, TIMER_NOT_NOW_MESSAGE)
        secs = _seconds(seconds, TIMER_MIN_SECONDS, TIMER_MAX_SECONDS)
        self.timer = RunningTimer(self._now_ms() + secs * 1000, secs)
        self._changed()

    def extend_timer(self, seconds: object) -> None:
        """Add time. A timer that already ran out restarts with just the added time."""
        if self.status != Status.MATCHED or self.timer is None:
            raise DomainError(ErrorCode.INVALID_STATE, TIMER_NOT_NOW_MESSAGE)
        secs = _seconds(seconds, TIMER_MIN_SECONDS, TIMER_EXTEND_MAX_SECONDS)
        now = self._now_ms()
        if self.timer.ends_at_ms <= now:
            self.timer = RunningTimer(now + secs * 1000, secs)
        else:
            self.timer = RunningTimer(
                self.timer.ends_at_ms + secs * 1000, self.timer.duration_sec + secs
            )
        self._changed()

    def stop_timer(self) -> None:
        if self.timer is not None:
            self.timer = None
            self._changed()

    def set_lock(self, locked: bool) -> None:
        if self.is_locked != locked:
            self.is_locked = locked
            self._changed()

    def remove_participant(self, public_id: str) -> str:
        """Remove a participant by public id; returns their studentId (for notification)."""
        for student_id, participant in self.participants.items():
            if participant.public_id == public_id:
                del self.participants[student_id]
                # legacy: the prototype had no removal. Their current-round answer goes
                # too, so counts stay consistent; formed groups are a snapshot and stay.
                self.answers.pop(student_id, None)
                self._changed()
                return student_id
        raise DomainError(ErrorCode.INVALID_INPUT, "その参加者は見つかりませんでした。")

    def start(self, raw_title: object, plan_item_id: object = None) -> None:
        """startSession: WAITING → ANSWERING. Other states are a no-op."""
        if self.status != Status.WAITING:
            return
        title = _require_title(raw_title)
        self.answers.clear()
        self.groups.clear()
        self.history.clear()
        self.records.clear()
        self.met.clear()
        self.final_recheck_round = None
        self.timer = None
        self.round = 1
        self.status = Status.ANSWERING
        self.title = title
        self._mark_plan_item(plan_item_id)
        self._changed()

    def match(self) -> None:
        """runMatching: ANSWERING/MATCHED → MATCHED. Rematch discards done flags."""
        if self.status not in (Status.ANSWERING, Status.MATCHED):
            raise DomainError(
                ErrorCode.INVALID_STATE,
                "今はマッチングできません（回答受付中のみ実行できます）。",
            )
        if not self.answers:
            raise DomainError(ErrorCode.NO_ANSWERS)

        lists: dict[Choice, list[matching.Student]] = {"ok": [], "unsure": [], "help": []}
        for answer in self.answers.values():
            lists[answer.choice].append(matching.Student(answer.student_id, answer.name))
        size = self.group_size

        def build(
            ok: list[matching.Student],
            unsure: list[matching.Student],
            help_: list[matching.Student],
        ) -> list[matching.Group]:
            if size is None:
                return matching.build_groups(ok, unsure, help_)
            return matching.build_sized_groups(ok, unsure, help_, size)

        met = self._met_so_far()
        if self.avoid_repeat and met:
            # legacy: opt-in. Same grouping rules, but the shuffle with the fewest repeated
            # partners wins (CLAUDE.md §6.2). Off → exactly the prototype's single shuffle.
            groups = matching.build_avoiding_repeats(
                lists["ok"], lists["unsure"], lists["help"], build, met, self._rng
            )
        else:
            groups = build(
                matching.shuffle(lists["ok"], self._rng),
                matching.shuffle(lists["unsure"], self._rng),
                matching.shuffle(lists["help"], self._rng),
            )
        self.groups = [MatchedGroup(g) for g in groups]
        # Rematch: teaching starts over, so the after-teaching answers start over too.
        for answer in self.answers.values():
            answer.recheck = None
        self.status = Status.MATCHED
        if self.timer_auto_start:
            # New groups → a fresh teaching time (a manually started timer survives a rematch).
            self.timer = RunningTimer(
                self._now_ms() + self.timer_seconds * 1000, self.timer_seconds
            )
        self._changed()

    def _met_so_far(self) -> dict[matching.PairKey, int]:
        """Pairs met in archived rounds, plus the current groups when rematching (組み直す
        should not hand out the same partners again)."""
        met = dict(self.met)
        if self.status == Status.MATCHED:
            for mg in self.groups:
                for key in matching.pair_keys(mg.group):
                    met[key] = met.get(key, 0) + 1
        return met

    def next_round(self, raw_title: object, plan_item_id: object = None) -> None:
        """nextRound: ANSWERING/MATCHED → ANSWERING (round + 1)."""
        if self.status not in (Status.ANSWERING, Status.MATCHED):
            raise DomainError(ErrorCode.INVALID_STATE, "授業が始まっていません。")
        title = _require_title(raw_title)
        self._archive_round()
        self.round += 1
        self.status = Status.ANSWERING
        self.title = title
        self.answers.clear()
        self.groups.clear()
        self.timer = None
        self._mark_plan_item(plan_item_id)
        self._changed()

    def end(self) -> None:
        """endSession: any state except ENDED → ENDED."""
        if self.status == Status.ENDED:
            return
        self.final_recheck_round = None
        if self.status == Status.MATCHED and self.answers and self.groups:
            # Groups were formed for the last question: its もう一回チェック stays open.
            self.final_recheck_round = self.round
        if self.status in (Status.ANSWERING, Status.MATCHED):
            self._archive_round()
        self.status = Status.ENDED
        self.answers.clear()
        self.groups.clear()
        self.timer = None
        self._changed()

    def reset(self) -> None:
        """resetSession: any state → WAITING, round 1.

        legacy: the prototype cleared every participant and relied on open pages to
        re-register. We keep connected students (same outcome) and drop the rest.
        """
        kept = {sid: p for sid, p in self.participants.items() if p.connections > 0}
        self._dropped_by_reset |= set(self.participants) - set(kept)
        self.participants = kept
        self.answers.clear()
        self.groups.clear()
        self.history.clear()
        self.records.clear()
        self.met.clear()
        self.final_recheck_round = None
        self.timer = None
        # The plan is the teacher's preparation: kept, but every question is "unasked" again.
        for entry in self.plan:
            entry.used_in_round = None
        self.round = 1
        self.status = Status.WAITING
        self.title = default_title(1)
        self._changed()

    def _archive_round(self) -> None:
        """archiveRound_: only rounds with at least one answer are recorded."""
        if not self.answers:
            return
        # Memory guard: a real class asks a few dozen questions at most.
        while len(self.history) >= MAX_ARCHIVED_ROUNDS:
            dropped = self.history.pop(0)["round"]
            for student_id in list(self.records):
                kept = [r for r in self.records[student_id] if r.round != dropped]
                if kept:
                    self.records[student_id] = kept
                else:
                    del self.records[student_id]
        counts: dict[Choice, int] = {"ok": 0, "unsure": 0, "help": 0}
        rechecked = could_improve = improved = 0
        for answer in self.answers.values():
            counts[answer.choice] += 1
            if answer.recheck is not None:
                rechecked += 1
                if answer.choice != "ok":
                    could_improve += 1
                    if _RANK[answer.recheck] > _RANK[answer.choice]:
                        improved += 1
        for mg in self.groups:
            for key in matching.pair_keys(mg.group):
                self.met[key] = self.met.get(key, 0) + 1
        answered_ids = set(self.answers)
        # Groups count only if they contain an answer of this round (as the prototype's
        # history rows were derived from answers).
        relevant = [
            mg for mg in self.groups if any(m.student_id in answered_ids for m in mg.group.members)
        ]
        for answer in self.answers.values():
            found = self.group_of(answer.student_id)
            group_no: int | None = None
            group_type: GroupType | None = None
            role: Role | None = None
            partners: list[str] = []
            if found is not None:
                group_no, mg = found
                group_type = mg.group.type
                for member in mg.group.members:
                    if member.student_id == answer.student_id:
                        role = member.role
                    else:
                        partners.append(member.name)
            self.records.setdefault(answer.student_id, []).append(
                RecordEntry(
                    round=self.round,
                    title=self.title,
                    name=answer.name,
                    choice=answer.choice,
                    group_no=group_no,
                    group_type=group_type,
                    role=role,
                    partners=partners,
                    recheck=answer.recheck,
                )
            )
        self.history.append(
            RoundSummary(
                round=self.round,
                title=self.title,
                answered=len(self.answers),
                ok=counts["ok"],
                unsure=counts["unsure"],
                help=counts["help"],
                groupCount=len(relevant),
                doneCount=sum(1 for mg in relevant if mg.done),
                rechecked=rechecked,
                couldImprove=could_improve,
                improved=improved,
            )
        )

    # ---------------------------------------------------------- student actions

    def answer(self, student_id: str, choice: Choice) -> None:
        """submitAnswer: upsert while ANSWERING."""
        participant = self._require_participant(student_id)
        if self.status != Status.ANSWERING:
            raise DomainError(ErrorCode.INVALID_STATE, "今は回答を受け付けていません。")
        existing = self.answers.get(student_id)
        if existing is not None:
            if existing.choice == choice and existing.name == participant.name:
                return
            existing.choice = choice
            existing.name = participant.name
        else:
            self.answers[student_id] = Answer(student_id, participant.name, choice)
        self._changed()

    def student_chat(self, student_id: str, raw_text: object) -> None:
        participant = self._require_participant(student_id)
        if self.status != Status.MATCHED:
            raise DomainError(ErrorCode.INVALID_STATE, CHAT_NOT_NOW_MESSAGE)
        if not self.chat_enabled:
            raise DomainError(ErrorCode.INVALID_STATE, CHAT_OFF_MESSAGE)
        found = self.group_of(student_id)
        if found is None or len(found[1].group.members) < 2:
            raise DomainError(ErrorCode.INVALID_STATE, "チャットできる相手がいません。")
        text = clean_chat(raw_text)
        if not text:
            raise DomainError(ErrorCode.INVALID_INPUT, "メッセージを入力してください。")
        found[1].append(student_id, participant.name, text, self._now_ms())
        self._changed()

    def group_done(self, student_id: str) -> None:
        """markGroupDone: marks the caller's whole group. No-op outside MATCHED."""
        self._require_participant(student_id)
        if self.status != Status.MATCHED:
            return
        found = self.group_of(student_id)
        if found is None:
            return
        _, mg = found
        if not mg.done:
            mg.done = True
            # A finished group no longer needs the teacher to come over.
            mg.help_called_at = None
            self._changed()

    def _final_recheck(self, student_id: str, choice: Choice) -> None:
        """もう一回チェック for the last question after ENDED: updates the archive in place."""
        entry = self.final_recheck_entry(student_id)
        if entry is None:
            raise DomainError(ErrorCode.INVALID_STATE, RECHECK_NOT_NOW_MESSAGE)
        if entry.recheck == choice:
            return
        entry.recheck = choice
        rechecked = could_improve = improved = 0
        # The final round is the last one archived, so it is each student's last entry:
        # O(students), not O(students × rounds), however often answers change.
        for entries in self.records.values():
            e = entries[-1] if entries else None
            if e is None or e.round != entry.round or e.recheck is None:
                continue
            rechecked += 1
            if e.choice != "ok":
                could_improve += 1
                if _RANK[e.recheck] > _RANK[e.choice]:
                    improved += 1
        for summary in self.history:
            if summary["round"] == entry.round:
                summary["rechecked"] = rechecked
                summary["couldImprove"] = could_improve
                summary["improved"] = improved
        self._changed()

    def call_teacher(self, student_id: str, active: bool) -> None:
        """先生をよぶ / 取り消す for the caller's whole group (MATCHED only)."""
        self._require_participant(student_id)
        if self.status != Status.MATCHED:
            raise DomainError(ErrorCode.INVALID_STATE, HELP_CALL_NOT_NOW_MESSAGE)
        found = self.group_of(student_id)
        if found is None:
            raise DomainError(ErrorCode.INVALID_STATE, HELP_CALL_NOT_NOW_MESSAGE)
        mg = found[1]
        if active and mg.help_called_at is None:
            # Keep the first call's time: the teacher sees calls in the order they came.
            mg.help_called_at = self._now_ms()
            self._changed()
        elif not active and mg.help_called_at is not None:
            mg.help_called_at = None
            self._changed()

    def recheck(self, student_id: str, choice: Choice) -> None:
        """もう一回チェック: upsert the understanding after teaching.

        Only while MATCHED, with the setting on, for a student who answered this round and
        whose group has finished teaching (教え合い完了).
        """
        self._require_participant(student_id)
        if not self.recheck_enabled:
            raise DomainError(ErrorCode.INVALID_STATE, RECHECK_OFF_MESSAGE)
        if self.status == Status.ENDED:
            self._final_recheck(student_id, choice)
            return
        answer = self.answers.get(student_id)
        found = self.group_of(student_id)
        if self.status != Status.MATCHED or answer is None or found is None or not found[1].done:
            raise DomainError(ErrorCode.INVALID_STATE, RECHECK_NOT_NOW_MESSAGE)
        if answer.recheck != choice:
            answer.recheck = choice
            self._changed()


class RoomStore:
    def __init__(
        self,
        clock: Callable[[], float] = time.time,
        max_rooms: int = MAX_ROOMS,
    ) -> None:
        self._clock = clock
        self._max_rooms = max_rooms
        self._rooms: dict[str, Room] = {}

    def __len__(self) -> int:
        return len(self._rooms)

    def create(self) -> Room:
        self.sweep()
        if len(self._rooms) >= self._max_rooms:
            raise DomainError(ErrorCode.ROOM_LIMIT_REACHED)
        while True:
            code = f"{secrets.randbelow(1_000_000):06d}"
            if code not in self._rooms:
                break
        room = Room(code, secrets.token_urlsafe(32), clock=self._clock)
        self._rooms[code] = room
        return room

    def get(self, code: str) -> Room | None:
        room = self._rooms.get(code)
        if room is None:
            return None
        if room.is_expired(self._clock()):
            del self._rooms[code]
            return None
        return room

    def delete(self, code: str) -> Room | None:
        return self._rooms.pop(code, None)

    def sweep(self) -> list[Room]:
        """Remove rooms idle for longer than the TTL. Returns what was removed."""
        now = self._clock()
        expired = [room for room in self._rooms.values() if room.is_expired(now)]
        for room in expired:
            del self._rooms[room.code]
        return expired

    def clear(self) -> None:
        self._rooms.clear()


store = RoomStore()
