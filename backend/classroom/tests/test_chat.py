from __future__ import annotations

import random

import pytest

from classroom.protocol import CHAT_MAX_LEN, CHAT_MAX_MESSAGES, ErrorCode
from classroom.snapshots import student_view, teacher_view
from classroom.store import DomainError, Room


def matched_room(n: int = 4, chat: bool = True) -> tuple[Room, list[str]]:
    room = Room("123456", "t" * 43, rng=random.Random(3))
    ids = []
    for i in range(n):
        sid = f"student_{i:03d}"
        room.admit(sid, f"生徒{i}")
        room.connect(sid)
        ids.append(sid)
    room.set_chat(chat)
    room.start("問題")
    for sid, choice in zip(ids, ["ok", "help"] * n, strict=False):
        room.answer(sid, choice)  # type: ignore[arg-type]
    room.match()
    return room, ids


def group_mates(room: Room, sid: str) -> list[str]:
    found = room.group_of(sid)
    assert found is not None
    return [m.student_id for m in found[1].group.members if m.student_id != sid]


def raises(code: ErrorCode) -> pytest.RaisesExc[DomainError]:
    return pytest.raises(DomainError, match=code.value)


def test_chat_is_off_by_default_and_a_room_setting() -> None:
    room = Room("123456", "t" * 43)
    assert room.chat_enabled is False
    room.set_chat(True)
    room.reset()
    assert room.chat_enabled is True


def test_messages_reach_only_the_group() -> None:
    room, ids = matched_room(4)
    sender = ids[0]
    mate = group_mates(room, sender)[0]
    outsider = next(s for s in ids if s != sender and s not in group_mates(room, sender))
    room.student_chat(sender, "  どこがわからない？ ")

    mine = student_view(room, sender)["matchInfo"]
    theirs = student_view(room, mate)["matchInfo"]
    other = student_view(room, outsider)["matchInfo"]
    assert mine is not None
    assert theirs is not None
    assert other is not None
    assert mine["chat"] is not None
    assert mine["chat"][0]["mine"] is True
    assert theirs["chat"] is not None
    assert theirs["chat"][0]["text"] == "どこがわからない？"
    assert theirs["chat"][0]["mine"] is False
    assert other["chat"] == []
    assert "student_" not in str(theirs)  # no studentIds leak through chat


def test_chat_requires_matched_and_enabled() -> None:
    room, ids = matched_room(2, chat=False)
    with raises(ErrorCode.INVALID_STATE):
        room.student_chat(ids[0], "hi")
    assert student_view(room, ids[0])["matchInfo"]["chat"] is None  # type: ignore[index]
    room.set_chat(True)
    room.student_chat(ids[0], "hi")
    room.next_round("次")
    with raises(ErrorCode.INVALID_STATE):
        room.student_chat(ids[0], "hi")


def test_empty_and_long_messages() -> None:
    room, ids = matched_room(2)
    with raises(ErrorCode.INVALID_INPUT):
        room.student_chat(ids[0], " ​\n ")
    room.student_chat(ids[0], "あ" * 500)
    assert len(room.groups[0].messages[0].text) == CHAT_MAX_LEN


def test_chat_is_ephemeral_per_group() -> None:
    room, ids = matched_room(2)
    room.student_chat(ids[0], "hi")
    room.match()  # rematch → new groups, empty chat
    assert all(not mg.messages for mg in room.groups)


def test_history_is_capped() -> None:
    room, ids = matched_room(2)
    for i in range(CHAT_MAX_MESSAGES + 5):
        room.student_chat(ids[0], f"m{i}")
    messages = room.groups[0].messages
    assert len(messages) == CHAT_MAX_MESSAGES
    assert messages[0].text == "m5"
    assert messages[-1].id == CHAT_MAX_MESSAGES + 5


def test_solo_student_cannot_chat() -> None:
    room = Room("123456", "t" * 43)
    room.admit("solo_1", "ひとり")
    room.set_chat(True)
    room.start("問題")
    room.answer("solo_1", "ok")
    room.match()
    assert student_view(room, "solo_1")["matchInfo"]["chat"] is None  # type: ignore[index]
    with raises(ErrorCode.INVALID_STATE):
        room.student_chat("solo_1", "hi")


def test_teacher_watches_posts_and_deletes() -> None:
    room, ids = matched_room(4)
    room.student_chat(ids[0], "ひどいことば")
    group_no, _ = room.group_of(ids[0])  # type: ignore[misc]

    plain = teacher_view(room)
    assert plain["watchedChat"] is None
    assert plain["groups"][group_no - 1]["messageCount"] == 1

    watched = teacher_view(room, group_no)["watchedChat"]
    assert watched is not None
    assert watched["messages"][0]["text"] == "ひどいことば"

    room.delete_chat_message(group_no, watched["messages"][0]["id"])
    room.teacher_chat(group_no, "なかよく話そうね")
    info = student_view(room, ids[0])["matchInfo"]
    assert info is not None
    msgs = info["chat"]
    assert msgs is not None
    assert msgs[0]["deleted"] is True
    assert msgs[0]["text"] == ""
    assert msgs[1]["fromTeacher"] is True
    assert msgs[1]["name"] == "先生"
    assert teacher_view(room)["groups"][group_no - 1]["messageCount"] == 1

    with raises(ErrorCode.INVALID_INPUT):
        room.teacher_chat(99, "x")
    with raises(ErrorCode.INVALID_INPUT):
        room.delete_chat_message(group_no, 12345)


def test_rename_updates_chat_author() -> None:
    room, ids = matched_room(2)
    room.student_chat(ids[0], "hi")
    room.rename(ids[0], "あたらしい")
    assert room.groups[0].messages[0].name == "あたらしい"
