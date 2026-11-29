"""Room → views. Ports of ``buildStudentState_`` / ``buildTeacherState_``.

Students never see other students' answers: only their own choice, the counts
and their own group.
"""

from __future__ import annotations

from typing import TYPE_CHECKING

from .protocol import (
    MAX_PARTICIPANTS,
    ChatMessageView,
    Choice,
    FinalRecheck,
    GroupMemberView,
    GroupView,
    MatchInfo,
    ParticipantView,
    Partner,
    PlanItem,
    RecordRow,
    Status,
    StudentView,
    TeacherView,
    TimerSettings,
    TimerView,
    WatchedChat,
)
from .summary import build_summary

if TYPE_CHECKING:
    from .store import MatchedGroup, Room


def chat_view(mg: MatchedGroup, viewer_id: str | None) -> list[ChatMessageView]:
    """Messages of one group. ``viewer_id`` None = the teacher (nothing is "mine")."""
    return [
        ChatMessageView(
            id=m.id,
            name=m.name,
            text="" if m.deleted else m.text,
            at=m.at,
            fromTeacher=m.author_id is None,
            mine=viewer_id is not None and m.author_id == viewer_id,
            deleted=m.deleted,
        )
        for m in mg.messages
    ]


def timer_view(room: Room) -> TimerView | None:
    if room.status != Status.MATCHED or room.timer is None:
        return None
    return TimerView(endsAt=room.timer.ends_at_ms, durationSec=room.timer.duration_sec)


def record_view(room: Room, student_id: str) -> list[RecordRow]:
    return [
        RecordRow(
            round=r.round,
            title=r.title,
            choice=r.choice,
            groupNo=r.group_no,
            groupType=r.group_type,
            role=r.role,
            partners=list(r.partners),
            recheck=r.recheck,
        )
        for r in room.records.get(student_id, [])
    ]


def student_view(room: Room, student_id: str) -> StudentView:
    participant = room.participants.get(student_id)
    answer = room.answers.get(student_id)

    match_info: MatchInfo | None = None
    if room.status == Status.MATCHED:
        found = room.group_of(student_id)
        if found is not None:
            group_no, mg = found
            me = next(m for m in mg.group.members if m.student_id == student_id)
            has_partner = len(mg.group.members) > 1
            match_info = MatchInfo(
                groupNo=group_no,
                groupType=mg.group.type,
                myRole=me.role,
                done=mg.done,
                partners=[
                    Partner(name=m.name, role=m.role)
                    for m in mg.group.members
                    if m.student_id != student_id
                ],
                chat=chat_view(mg, student_id) if room.chat_enabled and has_partner else None,
                helpCalledAt=mg.help_called_at,
                helpOrder=room.help_order().get(group_no),
            )

    final = room.final_recheck_entry(student_id)
    if room.status == Status.MATCHED:
        my_recheck = answer.recheck if answer is not None else None
    else:
        my_recheck = final.recheck if final is not None else None

    return StudentView(
        roomCode=room.code,
        round=room.round,
        status=room.status,
        title=room.title,
        isLocked=room.is_locked,
        chatEnabled=room.chat_enabled,
        soundEnabled=room.sound_enabled,
        recheckEnabled=room.recheck_enabled,
        isRegistered=participant is not None,
        myName=participant.name if participant is not None else "",
        totalJoined=room.total_joined,
        totalAnswered=room.total_answered,
        myAnswer=answer.choice if answer is not None else None,
        myRecheck=my_recheck,
        finalRecheck=(
            FinalRecheck(title=final.title, choice=final.choice) if final is not None else None
        ),
        matchInfo=match_info,
        timer=timer_view(room),
        record=record_view(room, student_id) if room.status == Status.ENDED else None,
    )


def _recheck_of(room: Room, student_id: str) -> Choice | None:
    answer = room.answers.get(student_id)
    return answer.recheck if answer is not None else None


def teacher_view(room: Room, watch_group: int | None = None) -> TeacherView:
    ok: list[str] = []
    unsure: list[str] = []
    help_: list[str] = []
    for answer in room.answers.values():
        {"ok": ok, "unsure": unsure, "help": help_}[answer.choice].append(answer.name)

    unanswered = [p.name for sid, p in room.participants.items() if sid not in room.answers]

    groups: list[GroupView] = []
    if room.status == Status.MATCHED:
        groups = [
            GroupView(
                groupNo=index + 1,
                groupType=mg.group.type,
                done=mg.done,
                members=[
                    GroupMemberView(
                        name=m.name, role=m.role, recheck=_recheck_of(room, m.student_id)
                    )
                    for m in mg.group.members
                ],
                messageCount=mg.message_count,
                helpCalledAt=mg.help_called_at,
            )
            for index, mg in enumerate(room.groups)
        ]

    watched: WatchedChat | None = None
    if (
        room.status == Status.MATCHED
        and watch_group is not None
        and 1 <= watch_group <= len(room.groups)
    ):
        watched = WatchedChat(
            groupNo=watch_group, messages=chat_view(room.groups[watch_group - 1], None)
        )

    return TeacherView(
        roomCode=room.code,
        round=room.round,
        status=room.status,
        title=room.title,
        isLocked=room.is_locked,
        chatEnabled=room.chat_enabled,
        participantCount=len(room.participants),
        maxParticipants=MAX_PARTICIPANTS,
        participants=[
            ParticipantView(id=p.public_id, name=p.name, online=p.online)
            for p in room.participants.values()
        ],
        totalJoined=room.total_joined,
        totalAnswered=room.total_answered,
        okNames=ok,
        unsureNames=unsure,
        helpNames=help_,
        unansweredNames=unanswered,
        groups=groups,
        doneGroups=sum(1 for g in groups if g["done"]),
        summary=build_summary(room) if room.status == Status.ENDED else None,
        plan=[PlanItem(id=e.id, title=e.title, usedInRound=e.used_in_round) for e in room.plan],
        groupSize=room.group_size,
        avoidRepeat=room.avoid_repeat,
        recheckEnabled=room.recheck_enabled,
        soundEnabled=room.sound_enabled,
        timerSettings=TimerSettings(autoStart=room.timer_auto_start, seconds=room.timer_seconds),
        timer=timer_view(room),
        watchedChat=watched,
    )
