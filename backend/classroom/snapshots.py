"""Room → views. Ports of ``buildStudentState_`` / ``buildTeacherState_``.

Students never see other students' answers: only their own choice, the counts
and their own group.
"""

from __future__ import annotations

from typing import TYPE_CHECKING

from .protocol import (
    MAX_PARTICIPANTS,
    ChatMessageView,
    GroupMemberView,
    GroupView,
    MatchInfo,
    ParticipantView,
    Partner,
    Status,
    StudentView,
    TeacherView,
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
            )

    return StudentView(
        roomCode=room.code,
        round=room.round,
        status=room.status,
        title=room.title,
        isLocked=room.is_locked,
        chatEnabled=room.chat_enabled,
        isRegistered=participant is not None,
        myName=participant.name if participant is not None else "",
        totalJoined=room.total_joined,
        totalAnswered=room.total_answered,
        myAnswer=answer.choice if answer is not None else None,
        matchInfo=match_info,
    )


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
                members=[GroupMemberView(name=m.name, role=m.role) for m in mg.group.members],
                messageCount=mg.message_count,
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
        watchedChat=watched,
    )
