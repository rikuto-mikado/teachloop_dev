"""Wire protocol shared with the frontend.

Keep this file in 1:1 sync with ``frontend/src/types/protocol.ts`` (CLAUDE.md §7.4).
"""

from __future__ import annotations

from enum import StrEnum
from typing import Literal, TypedDict

MAX_PARTICIPANTS = 50
MAX_ROOMS = 500
NAME_MAX_LEN = 20
TITLE_MAX_LEN = 40
CHAT_MAX_LEN = 200
CHAT_MAX_MESSAGES = 60  # per group; the oldest are dropped
CHAT_BURST = 5  # messages …
CHAT_BURST_SECONDS = 5.0  # … per this window, per connection
GROUP_SIZE_MIN = 3  # teacher-chosen group size (None = automatic, the prototype's pairs)
GROUP_SIZE_MAX = 6
PLAN_MAX_ITEMS = 30  # question plan entries per room
MAX_ARCHIVED_ROUNDS = 100  # per session; the oldest are dropped (memory guard)
TIMER_MIN_SECONDS = 30
TIMER_MAX_SECONDS = 60 * 60
TIMER_DEFAULT_SECONDS = 3 * 60
ROOM_TTL_SECONDS = 12 * 60 * 60
HELLO_TIMEOUT_SECONDS = 5.0


class Status(StrEnum):
    WAITING = "WAITING"
    ANSWERING = "ANSWERING"
    MATCHED = "MATCHED"
    ENDED = "ENDED"


Choice = Literal["ok", "unsure", "help"]
CHOICES: tuple[Choice, ...] = ("ok", "unsure", "help")
Role = Literal["teach", "learn", "share"]
GroupType = Literal["teach_pair", "share", "all_help"]
ClientRole = Literal["host", "student"]


class ErrorCode(StrEnum):
    ROOM_NOT_FOUND = "ROOM_NOT_FOUND"
    ROOM_LOCKED = "ROOM_LOCKED"
    ROOM_FULL = "ROOM_FULL"
    ROOM_LIMIT_REACHED = "ROOM_LIMIT_REACHED"
    UNAUTHORIZED = "UNAUTHORIZED"
    INVALID_STATE = "INVALID_STATE"
    INVALID_INPUT = "INVALID_INPUT"
    NO_ANSWERS = "NO_ANSWERS"
    RATE_LIMITED = "RATE_LIMITED"
    REMOVED = "REMOVED"
    INTERNAL = "INTERNAL"


# Default display text. Call sites may pass a more specific message.
ERROR_MESSAGES: dict[ErrorCode, str] = {
    ErrorCode.ROOM_NOT_FOUND: "部屋が見つかりません。番号を確認してください。",
    ErrorCode.ROOM_LOCKED: "現在この部屋は入室が締め切られています。",
    ErrorCode.ROOM_FULL: f"この部屋は満員です（上限{MAX_PARTICIPANTS}人）。",
    ErrorCode.ROOM_LIMIT_REACHED: (
        "ただいま部屋をこれ以上作成できません。少し時間をおいてもう一度お試しください。"
    ),
    ErrorCode.UNAUTHORIZED: "この部屋を操作する権限がありません。",
    ErrorCode.INVALID_STATE: "今はこの操作はできません。",
    ErrorCode.INVALID_INPUT: "入力内容を確認してください。",
    ErrorCode.NO_ANSWERS: "まだ回答した生徒がいません。",
    ErrorCode.RATE_LIMITED: "操作が多すぎます。少し待ってからもう一度お試しください。",
    ErrorCode.REMOVED: "先生によって退出しました。",
    ErrorCode.INTERNAL: "エラーが発生しました。もう一度お試しください。",
}

# Application WebSocket close codes (4000-4999 are reserved for applications).
CLOSE_NOT_FOUND = 4404
CLOSE_UNAUTHORIZED = 4401
CLOSE_REJECTED = 4403
CLOSE_HELLO_TIMEOUT = 4408
CLOSE_GONE = 4410
CLOSE_BAD_REQUEST = 4400
# Not terminal: the client retries with backoff (a shared school IP may be briefly throttled).
CLOSE_RATE_LIMITED = 4429


# ---------------------------------------------------------------------------
# Views
# ---------------------------------------------------------------------------


class ChatMessageView(TypedDict):
    id: int
    name: str
    text: str  # "" when deleted
    at: int  # epoch milliseconds
    fromTeacher: bool
    mine: bool  # always False in teacher views
    deleted: bool


class Partner(TypedDict):
    name: str
    role: Role


class MatchInfo(TypedDict):
    groupNo: int
    groupType: GroupType
    myRole: Role
    done: bool
    partners: list[Partner]
    # Group chat for this group; None when chat is off or the student has no partner.
    chat: list[ChatMessageView] | None


class TimerView(TypedDict):
    endsAt: int  # epoch ms (server clock); the time is up once it has passed
    durationSec: int  # total length including extensions (for progress displays)


class TimerSettings(TypedDict):
    autoStart: bool  # start a timer automatically whenever groups are formed
    seconds: int


class PlanItem(TypedDict):
    id: str
    title: str
    usedInRound: int | None  # the round it was asked in; None = not asked yet


class RecordRow(TypedDict):
    """One archived round, from one student's point of view (their own data only)."""

    round: int
    title: str
    choice: Choice
    groupNo: int | None
    groupType: GroupType | None
    role: Role | None
    partners: list[str]


class StudentView(TypedDict):
    roomCode: str
    round: int
    status: Status
    title: str
    isLocked: bool
    chatEnabled: bool
    soundEnabled: bool  # the teacher allows sound effects on students' devices
    isRegistered: bool
    myName: str
    totalJoined: int
    totalAnswered: int
    myAnswer: Choice | None
    matchInfo: MatchInfo | None
    timer: TimerView | None  # only while MATCHED
    record: list[RecordRow] | None  # only while ENDED: this student's own answers


class ParticipantView(TypedDict):
    id: str
    name: str
    online: bool


class GroupMemberView(TypedDict):
    name: str
    role: Role


class GroupView(TypedDict):
    groupNo: int
    groupType: GroupType
    done: bool
    members: list[GroupMemberView]
    messageCount: int


class RoundSummary(TypedDict):
    round: int
    title: str
    answered: int
    ok: int
    unsure: int
    help: int
    groupCount: int
    doneCount: int


class StudentSummary(TypedDict):
    name: str
    choices: list[Choice | None]  # aligned with SessionSummary.rounds


class SessionSummary(TypedDict):
    totalJoined: int
    roundCount: int
    rounds: list[RoundSummary]
    students: list[StudentSummary]


class WatchedChat(TypedDict):
    groupNo: int
    messages: list[ChatMessageView]


class TeacherView(TypedDict):
    roomCode: str
    round: int
    status: Status
    title: str
    isLocked: bool
    chatEnabled: bool
    participantCount: int
    maxParticipants: int
    participants: list[ParticipantView]
    totalJoined: int
    totalAnswered: int
    okNames: list[str]
    unsureNames: list[str]
    helpNames: list[str]
    unansweredNames: list[str]
    groups: list[GroupView]
    doneGroups: int
    summary: SessionSummary | None
    plan: list[PlanItem]
    groupSize: int | None  # None = automatic (pairs / trios, the prototype's algorithm)
    soundEnabled: bool
    timerSettings: TimerSettings
    timer: TimerView | None
    # The one group chat this host connection is watching (host.watch_chat), if any.
    watchedChat: WatchedChat | None


# ---------------------------------------------------------------------------
# REST payloads
# ---------------------------------------------------------------------------


class CreateRoomResponse(TypedDict):
    roomCode: str
    hostToken: str


class RoomLookupResponse(TypedDict, total=False):
    exists: bool
    isLocked: bool
    participantCount: int
    maxParticipants: int
    status: Status
    isRegistered: bool


class ErrorBody(TypedDict):
    code: ErrorCode
    message: str


class ErrorResponse(TypedDict):
    error: ErrorBody
