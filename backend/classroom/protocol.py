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
HELP_CALL_BURST = 4  # 先生をよぶ toggles …
HELP_CALL_BURST_SECONDS = 10.0  # … per this window, per connection
RECHECK_BURST = 6  # もう一回チェック changes …
RECHECK_BURST_SECONDS = 10.0  # … per this window, per connection
GROUP_CHECK_BURST = 6  # 教え合い完了 check-offs / undos …
GROUP_CHECK_BURST_SECONDS = 10.0  # … per this window, per connection
SQUAD_BURST = 8  # おたすけ隊 joins / responses / peer calls …
SQUAD_BURST_SECONDS = 10.0  # … per this window, per connection
# おたすけ隊: how long an offer waits for the helper's answer before it moves on. A group
# has at most one helper at a time (one open offer, or one visiting helper).
HELPER_OFFER_SECONDS = 15
MATCH_BURST = 4  # matchings (incl. 組み直す) …
MATCH_BURST_SECONDS = 10.0  # … per this window, per room (avoid-repeat search is costly)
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
# おたすけ隊, from the helper's side: off = not in the squad.
SquadStatus = Literal["off", "standby", "offered", "helping"]
# おたすけ隊, from the requesting group's side.
PeerHelpStatus = Literal["searching", "waiting", "helping"]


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
    fromHelper: bool  # written by a visiting おたすけ隊 helper (not a group member)


class Partner(TypedDict):
    name: str
    role: Role
    checked: bool  # 教え合い完了: this partner has checked off


class MatchInfo(TypedDict):
    groupNo: int
    groupType: GroupType
    myRole: Role
    # 教え合い完了 is unanimous: done once every member still in the room has checked off
    # (latched: it never goes back). See SPEC.md §5.1 "Group done".
    done: bool
    myChecked: bool  # this student has checked off
    checkedCount: int  # members still in the room who have checked off (incl. me)
    memberCount: int  # members still in the room (removed students drop out)
    partners: list[Partner]
    # Group chat for this group; None when chat is off or the student has no partner.
    chat: list[ChatMessageView] | None
    # 先生をよぶ: when someone in this group called the teacher (epoch ms); None = no call.
    helpCalledAt: int | None
    # Place in the teacher's queue (1 = the teacher comes here next); None = no call.
    helpOrder: int | None
    # おたすけ隊: this group's request for a peer helper; None = no request, no visit.
    peerHelp: PeerHelpView | None
    # おたすけ隊 helpers on standby and online right now (0 when the squad is off).
    squadStandby: int


class PeerHelpView(TypedDict):
    """おたすけ隊 for a group that asked for help (overlay: the helper stays in their group).

    - searching: an offer is out to one helper (who has HELPER_OFFER_SECONDS to answer);
    - waiting: nobody is free right now: the next free helper is asked automatically;
    - helping: a helper accepted and is with the group.
    """

    status: PeerHelpStatus
    requestedAt: int  # epoch ms: when the group asked (the queue is oldest first)
    helperName: str | None  # only while helping
    since: int | None  # epoch ms the helper accepted; only while helping


class SquadOffer(TypedDict):
    groupNo: int
    groupType: GroupType
    expiresAt: int  # epoch ms (server clock)
    durationSec: int


class SquadMember(TypedDict):
    name: str
    role: Role


class SquadVisit(TypedDict):
    groupNo: int
    groupType: GroupType
    since: int  # epoch ms
    members: list[SquadMember]
    # The visited group's chat; None when chat is off (or the group has one member).
    chat: list[ChatMessageView] | None


class SquadView(TypedDict):
    """おたすけ隊 from the helper's side. Offered once the student's own group is done."""

    status: SquadStatus
    # The last offer ran out without an answer (the helper left standby); cleared on rejoin.
    missed: bool
    offer: SquadOffer | None  # only while offered
    visit: SquadVisit | None  # only while helping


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
    recheck: Choice | None  # もう一回チェック after teaching; None = not answered


class FinalRecheck(TypedDict):
    """もう一回チェック for the last question, still open after the class ended."""

    title: str
    choice: Choice  # the student's first answer to that question


class OpenRecheck(TypedDict):
    """Teacher's view of the last question's もう一回チェック, still open after ENDED."""

    title: str
    asked: int  # students who were in a group on the last question
    answered: int


class StudentView(TypedDict):
    roomCode: str
    round: int
    status: Status
    title: str
    isLocked: bool
    chatEnabled: bool
    soundEnabled: bool  # the teacher allows sound effects on students' devices
    recheckEnabled: bool  # もう一回チェック is on for this room
    helpCallEnabled: bool  # 先生をよぶ is on for this room
    helperSquadEnabled: bool  # おたすけ隊 is on for this room
    isRegistered: bool
    myName: str
    totalJoined: int
    totalAnswered: int
    myAnswer: Choice | None
    myRecheck: Choice | None  # MATCHED: this round; ENDED: the last question (finalRecheck)
    # ENDED only: the last question's もう一回チェック can still be answered.
    finalRecheck: FinalRecheck | None
    matchInfo: MatchInfo | None
    timer: TimerView | None  # only while MATCHED
    record: list[RecordRow] | None  # only while ENDED: this student's own answers
    # おたすけ隊: MATCHED, squad on, and this student's own group is done; else None.
    squad: SquadView | None
    helpedCount: int  # groups this student went to help as おたすけ隊 (this session)


class ParticipantView(TypedDict):
    id: str
    name: str
    online: bool


class GroupMemberView(TypedDict):
    name: str
    role: Role
    checked: bool  # 教え合い完了: this member has checked off
    recheck: Choice | None  # もう一回チェック answer; None = not (yet) answered
    # おたすけ隊 (this member is still in this group; helping is an overlay elsewhere).
    squad: SquadStatus
    visitingGroupNo: int | None  # the group they are helping (only while helping)


class GroupView(TypedDict):
    groupNo: int
    groupType: GroupType
    done: bool  # every member still in the room checked off (latched)
    checkedCount: int  # members still in the room who have checked off
    memberCount: int  # members still in the room (removed students drop out)
    members: list[GroupMemberView]
    messageCount: int
    helpCalledAt: int | None  # 先生をよぶ (epoch ms); None = no open call
    peerHelp: PeerHelpView | None  # おたすけ隊 request / visit; None = neither


class RoundSummary(TypedDict):
    round: int
    title: str
    answered: int
    ok: int
    unsure: int
    help: int
    groupCount: int
    doneCount: int
    # もう一回チェック: how many answered it, how many of them had not chosen "ok" first,
    # and how many of those moved up (help → unsure/ok, unsure → ok).
    rechecked: int
    couldImprove: int
    improved: int


class StudentSummary(TypedDict):
    name: str
    choices: list[Choice | None]  # aligned with SessionSummary.rounds
    rechecks: list[Choice | None]  # もう一回チェック, aligned with SessionSummary.rounds


class SessionSummary(TypedDict):
    totalJoined: int
    roundCount: int
    rounds: list[RoundSummary]
    students: list[StudentSummary]
    openRecheck: OpenRecheck | None  # the last question still collects もう一回チェック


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
    avoidRepeat: bool  # prefer partners students have not worked with yet this session
    recheckEnabled: bool
    helpCallEnabled: bool
    helperSquadEnabled: bool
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
