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
from typing import Literal

from . import matching
from .protocol import (
    CHAT_MAX_MESSAGES,
    ERROR_MESSAGES,
    GROUP_SIZE_MAX,
    GROUP_SIZE_MIN,
    HELPER_OFFER_SECONDS,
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
    # Written by a visiting おたすけ隊 helper (who is not a member of this group).
    helper: bool = False


@dataclass(slots=True)
class PeerOffer:
    """おたすけ隊: one helper is asked to visit one group, until ``expires_at_ms``."""

    helper_id: str
    expires_at_ms: int


@dataclass(slots=True)
class Helper:
    """A student in the おたすけ隊 (only while MATCHED, once their own group is done)."""

    status: Literal["standby", "offered", "helping"] = "standby"
    # 1-based number of the group offered / being helped; None while on standby.
    group_no: int | None = None


@dataclass(slots=True)
class MatchedGroup:
    group: matching.Group
    # 教え合い完了 is unanimous: every member still in the room checks off (``done_by``);
    # ``done`` latches once they all have and never goes back (see ``Room._settle_done``).
    done: bool = False
    done_by: set[str] = field(default_factory=set)
    # Ephemeral group chat: lives exactly as long as this group (gone on rematch,
    # next round, end and reset).
    messages: list[ChatMessage] = field(default_factory=list)
    next_message_id: int = 1
    # 先生をよぶ: when the group called the teacher (epoch ms); None = no open call.
    help_called_at: int | None = None
    # おたすけ隊 — an overlay: a helper visits, but is never added to ``group.members``
    # (their own group keeps them, so no group ever empties and every count stays intact).
    # The request stays open from the group's ask until the visit (or the request) ends.
    peer_requested_at: int | None = None
    # At most HELPER_CAP_PER_GROUP (1): one pending offer, or one visiting helper.
    peer_offer: PeerOffer | None = None
    peer_helper: str | None = None  # studentId of the visiting helper
    peer_since: int | None = None  # epoch ms the helper accepted
    # Helpers who declined (or let the offer run out) for this request: never asked again.
    peer_declined: set[str] = field(default_factory=set)

    @property
    def message_count(self) -> int:
        return sum(1 for m in self.messages if not m.deleted)

    @property
    def peer_open(self) -> bool:
        """A peer-help request that still needs a helper (no offer out, nobody visiting)."""
        return (
            self.peer_requested_at is not None
            and self.peer_offer is None
            and self.peer_helper is None
        )

    def append(
        self, author_id: str | None, name: str, text: str, at: int, helper: bool = False
    ) -> ChatMessage:
        message = ChatMessage(self.next_message_id, author_id, name, text, at, helper=helper)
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
# Students dropped by resets who may still rejoin a locked room: the newest are kept (a
# few classes' worth), so repeated join/reset cycles cannot grow the set without bound.
_DROPPED_KEEP = MAX_PARTICIPANTS * 4
TIMER_NOT_NOW_MESSAGE = "タイマーは教え合いのあいだだけ使えます。"
PLAN_TOO_LONG_MESSAGE = f"問題リストは{PLAN_MAX_ITEMS}問までです。"


def _seconds(value: object, low: int, high: int) -> int:
    if isinstance(value, bool) or not isinstance(value, int) or not low <= value <= high:
        raise DomainError(ErrorCode.INVALID_INPUT, "時間の指定が正しくありません。")
    return value


CHAT_OFF_MESSAGE = "チャットは今オフになっています。"
CHAT_NOT_NOW_MESSAGE = "チャットは教え合いのあいだだけ使えます。"
HELP_CALL_NOT_NOW_MESSAGE = "先生をよべるのは教え合いのあいだだけです。"
HELP_CALL_OFF_MESSAGE = "先生をよぶは今オフになっています。手をあげて先生に知らせてね。"
SQUAD_OFF_MESSAGE = "おたすけ隊は今オフになっています。"
SQUAD_NOT_NOW_MESSAGE = "おたすけ隊は、教え合いのあいだだけ使えます。"
SQUAD_NOT_DONE_MESSAGE = "おたすけ隊には、自分のグループが完了してからなれます。"
SQUAD_PEER_DONE_MESSAGE = "グループはもう完了しているので、おたすけ隊はよべません。"
SQUAD_OFFER_GONE_MESSAGE = "この声かけは、もう終わっています。"
SQUAD_NOT_HELPING_MESSAGE = "今はおたすけに行っていません。"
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
        # Insertion-ordered and capped (see ``_DROPPED_KEEP``): join/reset cycles must not
        # grow it forever.
        self._dropped_by_reset: dict[str, None] = {}
        # Room settings: survive rounds and resets.
        self.plan: list[PlanEntry] = []
        self.group_size: int | None = None  # None = automatic (prototype algorithm)
        self.sound_enabled = True  # sound effects on students' devices
        self.timer_auto_start = False
        self.timer_seconds = TIMER_DEFAULT_SECONDS
        self.recheck_enabled = False  # もう一回チェック after teaching (opt-in)
        self.help_call_enabled = True  # 先生をよぶ (on by default, as before it was a setting)
        self.helper_squad_enabled = False  # おたすけ隊 (opt-in)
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
        # おたすけ隊 of the current groups (MATCHED only; cleared whenever groups change).
        self.squad: dict[str, Helper] = {}
        # Helpers whose last offer ran out unanswered (they left standby); told once.
        self.squad_missed: set[str] = set()
        # Groups each student went to help this session (cleared with the session).
        self.helped: dict[str, int] = {}
        # Bumped by every おたすけ隊 change: those reach every connection (standby counts show
        # on every group still working), not just one group's.
        self.squad_rev = 0
        self.offer_seconds = HELPER_OFFER_SECONDS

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
        return self._audience(found[1])

    def _audience(self, mg: MatchedGroup) -> frozenset[str]:
        """Who sees this group's own data: its members plus a visiting helper."""
        ids = {m.student_id for m in mg.group.members}
        if mg.peer_helper is not None:
            ids.add(mg.peer_helper)
        return frozenset(ids)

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

    def active_members(self, mg: MatchedGroup) -> list[matching.Member]:
        """Members still in the room. Groups are a snapshot, so a removed student stays in
        ``mg.group.members``; they must not count towards 教え合い完了."""
        return [m for m in mg.group.members if m.student_id in self.participants]

    def checked_count(self, mg: MatchedGroup) -> int:
        return sum(1 for m in self.active_members(mg) if m.student_id in mg.done_by)

    def recheck_open(self, student_id: str) -> bool:
        """もう一回チェック opens once this student has checked off and their group is done.
        In the class-wide group (all_help) the student's own check-off is enough: the teacher
        leads it, and one forgetful classmate must not hold back everyone else's answer."""
        found = self.group_of(student_id)
        if self.status != Status.MATCHED or found is None:
            return False
        mg = found[1]
        return student_id in mg.done_by and (mg.done or mg.group.type == "all_help")

    def _settle_done(self, mg: MatchedGroup) -> bool:
        """Latch ``done`` once every member still in the room has checked off.
        Returns True when the group just finished."""
        if mg.done:
            return False
        active = self.active_members(mg)
        if not active or any(m.student_id not in mg.done_by for m in active):
            return False
        mg.done = True
        # A finished group no longer needs the teacher to come over, nor a peer helper:
        # the visiting helper goes back to standby, ready for the next group.
        mg.help_called_at = None
        if self._end_peer(mg):
            self.squad_rev += 1
            self._dispatch()
        return True

    def group_member_ids(self, group_no: object) -> frozenset[str] | None:
        if isinstance(group_no, bool) or not isinstance(group_no, int):
            return None
        if not 1 <= group_no <= len(self.groups):
            return None
        return self._audience(self.groups[group_no - 1])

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
        self._dropped_by_reset.pop(student_id, None)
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
            # A helper on standby back online can be asked again.
            if student_id in self.squad:
                self._dispatch()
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

    def now_ms(self) -> int:
        """The room's clock in epoch ms (the offer watcher sleeps on it)."""
        return self._now_ms()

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

    def set_help_call(self, enabled: bool) -> None:
        """先生をよぶ on/off. Off closes every open call: no call is left in limbo, waiting
        for a teacher who no longer sees the queue."""
        if self.help_call_enabled == enabled:
            return
        self.help_call_enabled = enabled
        if not enabled:
            for mg in self.groups:
                mg.help_called_at = None
        self._changed()

    def set_helper_squad(self, enabled: bool) -> None:
        """おたすけ隊 on/off. Off ends every request, offer and visit at once."""
        if self.helper_squad_enabled == enabled:
            return
        self.helper_squad_enabled = enabled
        if not enabled:
            self._clear_squad()
        self._squad_changed()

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
                # 教え合い完了: they drop out of their group's count, so the members who
                # are left can still finish (and may just have, if they had all checked).
                # おたすけ隊: out of the squad (an offer to them moves on, a visit ends).
                if student_id in self.squad or student_id in self.squad_missed:
                    self.squad_missed.discard(student_id)
                    self._leave_squad(student_id)
                    self.squad_rev += 1
                found = self.group_of(student_id)
                if found is not None:
                    mg = found[1]
                    mg.done_by.discard(student_id)
                    # The group may just have finished; if nobody is left in it, its
                    # request for a helper goes with them.
                    if (
                        not self._settle_done(mg)
                        and not self.active_members(mg)
                        and self._end_peer(mg)
                    ):
                        self.squad_rev += 1
                self._dispatch()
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
        self.helped.clear()
        self._clear_squad()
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
        # New groups: every おたすけ隊 role, request and visit belonged to the old ones.
        self._clear_squad()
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
        self._clear_squad()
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
        self._clear_squad()
        self.timer = None
        self._changed()

    def reset(self) -> None:
        """resetSession: any state → WAITING, round 1.

        legacy: the prototype cleared every participant and relied on open pages to
        re-register. We keep connected students (same outcome) and drop the rest.
        """
        kept = {sid: p for sid, p in self.participants.items() if p.connections > 0}
        for student_id in self.participants:
            if student_id not in kept:
                self._dropped_by_reset.pop(student_id, None)
                self._dropped_by_reset[student_id] = None  # newest last
        overflow = len(self._dropped_by_reset) - _DROPPED_KEEP
        for student_id in list(self._dropped_by_reset)[: max(overflow, 0)]:
            del self._dropped_by_reset[student_id]
        self.participants = kept
        self.answers.clear()
        self.groups.clear()
        self.history.clear()
        self.records.clear()
        self.met.clear()
        self.helped.clear()
        self._clear_squad()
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

    def helper_chat(self, student_id: str, raw_text: object) -> int:
        """A visiting helper writes in the chat of the group they help. Returns its groupNo."""
        participant = self._require_participant(student_id)
        if self.status != Status.MATCHED:
            raise DomainError(ErrorCode.INVALID_STATE, CHAT_NOT_NOW_MESSAGE)
        if not self.chat_enabled:
            raise DomainError(ErrorCode.INVALID_STATE, CHAT_OFF_MESSAGE)
        helper = self.squad.get(student_id)
        if helper is None or helper.status != "helping" or helper.group_no is None:
            raise DomainError(ErrorCode.INVALID_STATE, SQUAD_NOT_HELPING_MESSAGE)
        text = clean_chat(raw_text)
        if not text:
            raise DomainError(ErrorCode.INVALID_INPUT, "メッセージを入力してください。")
        self.groups[helper.group_no - 1].append(
            student_id, participant.name, text, self._now_ms(), helper=True
        )
        self._changed()
        return helper.group_no

    def group_done(self, student_id: str, checked: bool = True) -> None:
        """教え合い完了: check off (or undo) the caller's part. No-op outside MATCHED.

        legacy: the prototype's markGroupDone finished the whole group on the first tap.
        The group is now done only once every member still in the room has checked off
        (SPEC.md §5.6). Undo works while the group is still waiting; once it is done — and
        in the class-wide group, where a check-off opens the student's own もう一回チェック —
        a check-off is final. Every refusal is a silent no-op (e.g. an undo racing the
        partner's finishing tap).
        """
        self._require_participant(student_id)
        if self.status != Status.MATCHED:
            return
        found = self.group_of(student_id)
        if found is None:
            return
        _, mg = found
        if checked:
            if student_id in mg.done_by:
                return
            mg.done_by.add(student_id)
            self._settle_done(mg)
            self._changed()
        elif student_id in mg.done_by and not mg.done and mg.group.type != "all_help":
            mg.done_by.discard(student_id)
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
        if active and not self.help_call_enabled:
            raise DomainError(ErrorCode.INVALID_STATE, HELP_CALL_OFF_MESSAGE)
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
        whose teaching is over (``recheck_open``: checked off, group done).
        """
        self._require_participant(student_id)
        if not self.recheck_enabled:
            raise DomainError(ErrorCode.INVALID_STATE, RECHECK_OFF_MESSAGE)
        if self.status == Status.ENDED:
            self._final_recheck(student_id, choice)
            return
        answer = self.answers.get(student_id)
        if answer is None or not self.recheck_open(student_id):
            raise DomainError(ErrorCode.INVALID_STATE, RECHECK_NOT_NOW_MESSAGE)
        if answer.recheck != choice:
            answer.recheck = choice
            self._changed()

    # ------------------------------------------------------------ おたすけ隊
    # Every method below runs whole under ``room.lock`` and never awaits, so dispatch is
    # race-free: two helpers can never be offered (or accept) the same group, and a group
    # never gets a second offer while one is out.

    def _squad_changed(self) -> None:
        self.squad_rev += 1
        self._changed()

    def _helper_group(self, helper: Helper) -> MatchedGroup | None:
        if helper.group_no is None or not 1 <= helper.group_no <= len(self.groups):
            return None
        return self.groups[helper.group_no - 1]

    def squad_standby_count(self) -> int:
        """Helpers on standby who could be asked right now (online)."""
        return sum(
            1 for sid, h in self.squad.items() if h.status == "standby" and self._online(sid)
        )

    def _online(self, student_id: str) -> bool:
        participant = self.participants.get(student_id)
        return participant is not None and participant.online

    def _squad_gate(self, student_id: str) -> MatchedGroup:
        self._require_participant(student_id)
        if self.status != Status.MATCHED:
            raise DomainError(ErrorCode.INVALID_STATE, SQUAD_NOT_NOW_MESSAGE)
        if not self.helper_squad_enabled:
            raise DomainError(ErrorCode.INVALID_STATE, SQUAD_OFF_MESSAGE)
        found = self.group_of(student_id)
        if found is None:
            raise DomainError(ErrorCode.INVALID_STATE, SQUAD_NOT_NOW_MESSAGE)
        return found[1]

    def squad_join(self, student_id: str, active: bool) -> None:
        """おたすけ隊になる (standby) / やめる. Joining needs the student's own group done.
        Leaving works from any state: an open offer counts as declined, a visit ends."""
        if not active:
            self._require_participant(student_id)
            if student_id not in self.squad and student_id not in self.squad_missed:
                return
            self.squad_missed.discard(student_id)
            self._leave_squad(student_id)
            self._dispatch()
            self._squad_changed()
            return
        mg = self._squad_gate(student_id)
        if not mg.done:
            raise DomainError(ErrorCode.INVALID_STATE, SQUAD_NOT_DONE_MESSAGE)
        if student_id in self.squad:
            return
        self.squad_missed.discard(student_id)
        self.squad[student_id] = Helper()
        self._dispatch()
        self._squad_changed()

    def squad_respond(self, student_id: str, group_no: object, accept: bool) -> None:
        """The helper answers the offer for ``group_no``. A stale answer (the offer ran out,
        was withdrawn, or moved on) is refused, so it can never land on another group."""
        self._require_participant(student_id)
        self.expire_offers()
        helper = self.squad.get(student_id)
        mg = self._helper_group(helper) if helper is not None else None
        if (
            helper is None
            or mg is None
            or helper.status != "offered"
            or isinstance(group_no, bool)
            or group_no != helper.group_no
            or mg.peer_offer is None
            or mg.peer_offer.helper_id != student_id
        ):
            raise DomainError(ErrorCode.INVALID_STATE, SQUAD_OFFER_GONE_MESSAGE)
        mg.peer_offer = None
        if accept:
            helper.status = "helping"
            mg.peer_helper = student_id
            mg.peer_since = self._now_ms()
            # Counted when they set off: they went to help, whatever happens next.
            self.helped[student_id] = self.helped.get(student_id, 0) + 1
        else:
            mg.peer_declined.add(student_id)
            helper.status = "standby"
            helper.group_no = None
            self._dispatch()
        self._squad_changed()

    def squad_finish(self, student_id: str) -> None:
        """おたすけ完了: the visit ends and the helper is back on standby (the loop)."""
        self._require_participant(student_id)
        helper = self.squad.get(student_id)
        mg = self._helper_group(helper) if helper is not None else None
        if helper is None or helper.status != "helping" or mg is None:
            return  # already over (e.g. the group finished first): a silent no-op
        self._end_peer(mg)
        self._dispatch()
        self._squad_changed()

    def peer_call(self, student_id: str, active: bool) -> None:
        """おたすけ隊をよぶ / 取り消す (or ありがとう, ending a visit) for the caller's group."""
        if not active:
            self._require_participant(student_id)
            found = self.group_of(student_id)
            if found is None or found[1].peer_requested_at is None:
                return
            self._end_peer(found[1])
            self._dispatch()
            self._squad_changed()
            return
        mg = self._squad_gate(student_id)
        if mg.done:
            raise DomainError(ErrorCode.INVALID_STATE, SQUAD_PEER_DONE_MESSAGE)
        if mg.group.type == "all_help":
            # The class-wide group is with the teacher already.
            raise DomainError(ErrorCode.INVALID_STATE, SQUAD_NOT_NOW_MESSAGE)
        if mg.peer_requested_at is not None:
            return  # one request per group; the first one keeps its place in line
        mg.peer_requested_at = self._now_ms()
        mg.peer_declined.clear()
        self._dispatch()
        self._squad_changed()

    def expire_offers(self) -> bool:
        """Offers past their time: the helper leaves standby (their phone is probably away,
        and must not stall the next group too) and the request moves on. True if any."""
        now = self._now_ms()
        expired = False
        for mg in self.groups:
            offer = mg.peer_offer
            if offer is None or offer.expires_at_ms > now:
                continue
            expired = True
            mg.peer_offer = None
            mg.peer_declined.add(offer.helper_id)
            self.squad.pop(offer.helper_id, None)
            self.squad_missed.add(offer.helper_id)
        if expired:
            self._dispatch()
            self._squad_changed()
        return expired

    def next_offer_deadline_ms(self) -> int | None:
        deadlines = [mg.peer_offer.expires_at_ms for mg in self.groups if mg.peer_offer]
        return min(deadlines) if deadlines else None

    def _dispatch(self) -> None:
        """Offer each open request, oldest first, to one free helper picked at random —
        never one who already passed on that group. One offer per group (the cap), one offer
        per helper. Requests nobody can take stay open ("waiting") until a helper frees up.
        The cap is structural: ``peer_offer`` / ``peer_helper`` hold one helper each, and only
        a request with neither (``peer_open``) is offered."""
        if self.status != Status.MATCHED or not self.helper_squad_enabled:
            return
        queue = sorted(
            (mg.peer_requested_at, index)
            for index, mg in enumerate(self.groups)
            if mg.peer_open and mg.peer_requested_at is not None
        )
        for _, index in queue:
            mg = self.groups[index]
            if mg.done or not self.active_members(mg):
                continue
            free = [
                sid
                for sid, h in self.squad.items()
                if h.status == "standby" and sid not in mg.peer_declined and self._online(sid)
            ]
            if not free:
                continue
            helper_id = self._rng.choice(free)
            self.squad[helper_id].status = "offered"
            self.squad[helper_id].group_no = index + 1
            mg.peer_offer = PeerOffer(helper_id, self._now_ms() + self.offer_seconds * 1000)
            self.squad_rev += 1

    def _end_peer(self, mg: MatchedGroup) -> bool:
        """Close a group's request: withdraw its offer, end its visit (the helper goes back
        to standby). True if there was anything to close."""
        if mg.peer_requested_at is None and mg.peer_offer is None and mg.peer_helper is None:
            return False
        for helper_id in (mg.peer_offer.helper_id if mg.peer_offer else None, mg.peer_helper):
            helper = self.squad.get(helper_id) if helper_id is not None else None
            if helper is not None:
                helper.status = "standby"
                helper.group_no = None
        mg.peer_requested_at = None
        mg.peer_offer = None
        mg.peer_helper = None
        mg.peer_since = None
        mg.peer_declined.clear()
        return True

    def _leave_squad(self, student_id: str) -> None:
        """Out of the squad: an open offer counts as declined, a visit ends."""
        helper = self.squad.pop(student_id, None)
        if helper is None:
            return
        mg = self._helper_group(helper)
        if mg is None:
            return
        if helper.status == "offered" and mg.peer_offer is not None:
            mg.peer_offer = None
            mg.peer_declined.add(student_id)
        elif helper.status == "helping" and mg.peer_helper == student_id:
            self._end_peer(mg)

    def _clear_squad(self) -> None:
        self.squad.clear()
        self.squad_missed.clear()
        for mg in self.groups:
            self._end_peer(mg)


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
