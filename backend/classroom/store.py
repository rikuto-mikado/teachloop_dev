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
    MAX_PARTICIPANTS,
    MAX_ROOMS,
    ROOM_TTL_SECONDS,
    Choice,
    ErrorCode,
    RoundSummary,
    Status,
)
from .validators import clean_chat, clean_name, clean_title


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

    @property
    def message_count(self) -> int:
        return sum(1 for m in self.messages if not m.deleted)

    def append(self, author_id: str | None, name: str, text: str, at: int) -> ChatMessage:
        message = ChatMessage(self.next_message_id, author_id, name, text, at)
        self.next_message_id += 1
        self.messages.append(message)
        del self.messages[:-CHAT_MAX_MESSAGES]
        return message


CHAT_OFF_MESSAGE = "チャットは今オフになっています。"
CHAT_NOT_NOW_MESSAGE = "チャットは教え合いのあいだだけ使えます。"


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
        if self.status != Status.MATCHED:
            raise DomainError(ErrorCode.INVALID_STATE, CHAT_NOT_NOW_MESSAGE)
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

    def start(self, raw_title: object) -> None:
        """startSession: WAITING → ANSWERING. Other states are a no-op."""
        if self.status != Status.WAITING:
            return
        title = _require_title(raw_title)
        self.answers.clear()
        self.groups.clear()
        self.history.clear()
        self.round = 1
        self.status = Status.ANSWERING
        self.title = title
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
        groups = matching.build_groups(
            matching.shuffle(lists["ok"], self._rng),
            matching.shuffle(lists["unsure"], self._rng),
            matching.shuffle(lists["help"], self._rng),
        )
        self.groups = [MatchedGroup(g) for g in groups]
        self.status = Status.MATCHED
        self._changed()

    def next_round(self, raw_title: object) -> None:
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
        self._changed()

    def end(self) -> None:
        """endSession: any state except ENDED → ENDED."""
        if self.status == Status.ENDED:
            return
        if self.status in (Status.ANSWERING, Status.MATCHED):
            self._archive_round()
        self.status = Status.ENDED
        self.answers.clear()
        self.groups.clear()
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
        self.round = 1
        self.status = Status.WAITING
        self.title = default_title(1)
        self._changed()

    def _archive_round(self) -> None:
        """archiveRound_: only rounds with at least one answer are recorded."""
        if not self.answers:
            return
        counts: dict[Choice, int] = {"ok": 0, "unsure": 0, "help": 0}
        for answer in self.answers.values():
            counts[answer.choice] += 1
        answered_ids = set(self.answers)
        # Groups count only if they contain an answer of this round (as the prototype's
        # history rows were derived from answers).
        relevant = [
            mg for mg in self.groups if any(m.student_id in answered_ids for m in mg.group.members)
        ]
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
