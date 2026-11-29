"""WebSocket endpoint ``/ws/rooms/<code>/`` (CLAUDE.md §7.2–7.3).

Flow: connect → client sends ``hello`` (≤ 5 s) → ``welcome`` + ``state``.
Every mutation bumps ``room.rev``; the acting connection gets its fresh state
immediately and every other affected connection gets a coalesced full snapshot
(fan-out via the in-process ``hub``).
"""

from __future__ import annotations

import asyncio
import contextlib
import json
import logging
import time
from collections.abc import Awaitable, Callable, Coroutine
from typing import Any, Literal

from channels.generic.websocket import AsyncJsonWebsocketConsumer

from .hub import hub
from .protocol import (
    CHAT_BURST,
    CHAT_BURST_SECONDS,
    CLOSE_BAD_REQUEST,
    CLOSE_GONE,
    CLOSE_HELLO_TIMEOUT,
    CLOSE_NOT_FOUND,
    CLOSE_RATE_LIMITED,
    CLOSE_REJECTED,
    CLOSE_UNAUTHORIZED,
    ERROR_MESSAGES,
    HELLO_TIMEOUT_SECONDS,
    HELP_CALL_BURST,
    HELP_CALL_BURST_SECONDS,
    RECHECK_BURST,
    RECHECK_BURST_SECONDS,
    ClientRole,
    ErrorCode,
)
from .ratelimit import (
    WS_MESSAGES_PER_SECOND,
    TokenBucket,
    client_ip_from_scope,
    room_miss_limiter,
)
from .snapshots import student_view, teacher_view
from .store import DomainError, Room, store
from .validators import is_host_token, is_participant_id, is_student_id, parse_choice

logger = logging.getLogger(__name__)

COALESCE_SECONDS = 0.04
MAX_REQ_ID_LEN = 64

Payload = dict[str, Any]
# Who must be told about a mutation: None = everyone in the room; a list = only these
# students (the host always is); NO_BROADCAST = nobody else (connection-local changes).
Scope = frozenset[str] | Literal["none"] | None
NO_BROADCAST: Literal["none"] = "none"


class RoomConsumer(AsyncJsonWebsocketConsumer):  # type: ignore[misc]
    code: str
    role: ClientRole | None
    student_id: str | None

    async def connect(self) -> None:
        self.code = self.scope["url_route"]["kwargs"]["code"]
        self.role = None
        self.student_id = None
        self._joined = False
        self._tasks: set[asyncio.Task[None]] = set()
        self._closing = False
        # Last view sent, serialized: a connection is only sent a state when *its* view
        # changed (e.g. a chat message in another group does not reach this student).
        self._last_sent_view = ""
        self._watch_group: int | None = None
        self._chat_bucket = TokenBucket(CHAT_BURST, CHAT_BURST_SECONDS, time.monotonic)
        # 先生をよぶ rings on the teacher's screen: a child tapping it repeatedly must not
        # turn into a stream of alerts.
        self._call_bucket = TokenBucket(HELP_CALL_BURST, HELP_CALL_BURST_SECONDS, time.monotonic)
        self._recheck_bucket = TokenBucket(RECHECK_BURST, RECHECK_BURST_SECONDS, time.monotonic)
        self._flush_task: asyncio.Task[None] | None = None
        self._bucket = TokenBucket(WS_MESSAGES_PER_SECOND, 1.0, time.monotonic)
        await self.accept()
        self._hello_task: asyncio.Task[None] | None = asyncio.create_task(self._hello_deadline())

    async def disconnect(self, code: int) -> None:
        self._closing = True
        for task in (self._hello_task, self._flush_task):
            if task is not None and not task.done():
                task.cancel()
        for task in list(self._tasks):
            task.cancel()
        if self._joined:
            hub.leave(self.code, self)
            self._joined = False
        if self.role == "student" and self.student_id is not None:
            room = store.get(self.code)
            if room is not None:
                async with room.lock:
                    room.disconnect(self.student_id)
                self._broadcast()

    # ------------------------------------------------------------------ inbound

    async def receive_json(self, content: Any, **kwargs: Any) -> None:
        if self._closing:
            return
        if not isinstance(content, dict):
            await self._send_error(None, ErrorCode.INVALID_INPUT)
            return
        req_id = content.get("reqId")
        if not (isinstance(req_id, str) and 0 < len(req_id) <= MAX_REQ_ID_LEN):
            req_id = None

        if not self._bucket.allow():
            await self._send_error(req_id, ErrorCode.RATE_LIMITED)
            return

        msg_type = content.get("type")
        if msg_type == "ping":
            await self.send_json({"type": "pong"})
            return

        if self.role is None:
            if msg_type != "hello":
                await self._reject(ErrorCode.UNAUTHORIZED, CLOSE_UNAUTHORIZED, req_id)
                return
            await self._handle_hello(content, req_id)
            return

        handler = self._handlers().get(msg_type) if isinstance(msg_type, str) else None
        if handler is None:
            await self._send_error(req_id, ErrorCode.INVALID_INPUT)
            return

        room = store.get(self.code)
        if room is None:
            await self._terminal({"type": "room_closed"})
            return
        rev_before = room.rev
        try:
            scope = await handler(room, content)
        except DomainError as exc:
            await self._send_error(req_id, exc.code, exc.message)
            if exc.code == ErrorCode.REMOVED:
                await self._terminal({"type": "removed"})
            return
        except Exception:
            logger.exception("unhandled error in %s", msg_type)
            await self._send_error(req_id, ErrorCode.INTERNAL)
            return

        if self.store_has_room():
            await self._send_state(room)
        if req_id is not None:
            await self.send_json({"type": "ack", "reqId": req_id})
        # Nothing changed (e.g. a repeated answer, cancelling a call that is not open):
        # nobody else needs a push. Without this, a client could make the server rebuild
        # every view in the room ~20 times a second for free.
        if scope != NO_BROADCAST and room.rev != rev_before:
            self._broadcast(scope)

    def store_has_room(self) -> bool:
        return store.get(self.code) is not None

    def _handlers(self) -> dict[str, Callable[[Room, Payload], Awaitable[Scope]]]:
        if self.role == "host":
            return {
                "host.start": self._host_start,
                "host.match": self._host_match,
                "host.next_round": self._host_next_round,
                "host.end": self._host_end,
                "host.reset": self._host_reset,
                "host.set_lock": self._host_set_lock,
                "host.remove_participant": self._host_remove_participant,
                "host.close_room": self._host_close_room,
                "host.set_chat": self._host_set_chat,
                "host.watch_chat": self._host_watch_chat,
                "host.chat_send": self._host_chat_send,
                "host.chat_delete": self._host_chat_delete,
                "host.set_plan": self._host_set_plan,
                "host.set_group_size": self._host_set_group_size,
                "host.set_sound": self._host_set_sound,
                "host.set_timer": self._host_set_timer,
                "host.timer_start": self._host_timer_start,
                "host.timer_extend": self._host_timer_extend,
                "host.timer_stop": self._host_timer_stop,
                "host.set_recheck": self._host_set_recheck,
                "host.set_avoid_repeat": self._host_set_avoid_repeat,
                "host.help_resolve": self._host_help_resolve,
            }
        return {
            "student.answer": self._student_answer,
            "student.group_done": self._student_group_done,
            "student.rename": self._student_rename,
            "student.chat_send": self._student_chat_send,
            "student.recheck": self._student_recheck,
            "student.help_call": self._student_help_call,
        }

    # -------------------------------------------------------------------- hello

    async def _hello_deadline(self) -> None:
        await asyncio.sleep(HELLO_TIMEOUT_SECONDS)
        if self.role is None and not self._closing:
            self._closing = True
            await self.close(code=CLOSE_HELLO_TIMEOUT)

    async def _handle_hello(self, content: Payload, req_id: str | None) -> None:
        # Same enumeration guard as the REST lookup: wrong codes cost the client IP a
        # token, and once it is out of tokens it learns nothing more.
        ip = client_ip_from_scope(self.scope)
        if not room_miss_limiter.has_tokens(ip):
            await self._reject(ErrorCode.RATE_LIMITED, CLOSE_RATE_LIMITED, req_id)
            return
        room = store.get(self.code)
        if room is None:
            room_miss_limiter.allow(ip)
            await self._reject(ErrorCode.ROOM_NOT_FOUND, CLOSE_NOT_FOUND, req_id)
            return

        role = content.get("role")
        if role == "host":
            token = content.get("hostToken")
            if not is_host_token(token) or not room.check_host(token):
                await self._reject(ErrorCode.UNAUTHORIZED, CLOSE_UNAUTHORIZED, req_id)
                return
            self.role = "host"
            async with room.lock:
                room.touch()
        elif role == "student":
            student_id = content.get("studentId")
            if not is_student_id(student_id):
                await self._reject(ErrorCode.INVALID_INPUT, CLOSE_BAD_REQUEST, req_id)
                return
            assert isinstance(student_id, str)  # noqa: S101 - narrowed by is_student_id
            try:
                async with room.lock:
                    room.admit(student_id, content.get("name"))
                    room.connect(student_id)
            except DomainError as exc:
                await self._reject(exc.code, CLOSE_REJECTED, req_id, exc.message)
                return
            self.role = "student"
            self.student_id = student_id
        else:
            await self._reject(ErrorCode.INVALID_INPUT, CLOSE_BAD_REQUEST, req_id)
            return

        if self._hello_task is not None:
            self._hello_task.cancel()
            self._hello_task = None
        hub.join(self.code, self)
        self._joined = True
        await self.send_json(
            {
                "type": "welcome",
                "role": self.role,
                "roomCode": room.code,
                "serverTime": int(time.time() * 1000),
            }
        )
        await self._send_state(room)
        if req_id is not None:
            await self.send_json({"type": "ack", "reqId": req_id})
        self._broadcast()

    # ------------------------------------------------------------- host actions

    async def _host_start(self, room: Room, content: Payload) -> None:
        async with room.lock:
            room.start(content.get("title"), content.get("planItemId"))

    async def _host_match(self, room: Room, content: Payload) -> None:
        # Per room (not per tab): with 同じペアをさける a matching tries many shuffles.
        if not room.match_bucket.allow():
            raise DomainError(
                ErrorCode.RATE_LIMITED,
                "組み直しが続いています。少し待ってからもう一度お試しください。",
            )
        async with room.lock:
            room.match()

    async def _host_next_round(self, room: Room, content: Payload) -> None:
        async with room.lock:
            room.next_round(content.get("title"), content.get("planItemId"))

    async def _host_end(self, room: Room, content: Payload) -> None:
        async with room.lock:
            room.end()

    async def _host_reset(self, room: Room, content: Payload) -> None:
        async with room.lock:
            room.reset()

    async def _host_set_lock(self, room: Room, content: Payload) -> None:
        locked = content.get("locked")
        if not isinstance(locked, bool):
            raise DomainError(ErrorCode.INVALID_INPUT)
        async with room.lock:
            room.set_lock(locked)

    async def _host_remove_participant(self, room: Room, content: Payload) -> None:
        participant_id = content.get("participantId")
        if not is_participant_id(participant_id):
            raise DomainError(ErrorCode.INVALID_INPUT)
        assert isinstance(participant_id, str)  # noqa: S101 - narrowed above
        async with room.lock:
            student_id = room.remove_participant(participant_id)
        hub.removed(self.code, student_id)

    async def _host_close_room(self, room: Room, content: Payload) -> None:
        async with room.lock:
            store.delete(room.code)
        logger.info("room closed by host (live rooms: %d)", len(store))
        hub.closed(room.code)

    async def _host_set_chat(self, room: Room, content: Payload) -> None:
        enabled = content.get("enabled")
        if not isinstance(enabled, bool):
            raise DomainError(ErrorCode.INVALID_INPUT)
        async with room.lock:
            room.set_chat(enabled)

    async def _host_watch_chat(self, room: Room, content: Payload) -> Scope:
        group_no = content.get("groupNo")
        if group_no is not None and (isinstance(group_no, bool) or not isinstance(group_no, int)):
            raise DomainError(ErrorCode.INVALID_INPUT)
        # Connection-local: only this host tab receives that group's messages.
        self._watch_group = group_no
        return NO_BROADCAST

    async def _host_chat_send(self, room: Room, content: Payload) -> Scope:
        self._take_chat_token()
        async with room.lock:
            room.teacher_chat(content.get("groupNo"), content.get("text"))
        return room.group_member_ids(content.get("groupNo"))

    async def _host_chat_delete(self, room: Room, content: Payload) -> Scope:
        async with room.lock:
            room.delete_chat_message(content.get("groupNo"), content.get("messageId"))
        return room.group_member_ids(content.get("groupNo"))

    # The plan and the timer settings are host-only data: students' views do not change.
    async def _host_set_plan(self, room: Room, content: Payload) -> Scope:
        async with room.lock:
            room.set_plan(content.get("items"))
        return frozenset()

    async def _host_set_group_size(self, room: Room, content: Payload) -> Scope:
        async with room.lock:
            room.set_group_size(content.get("size"))
        return frozenset()  # applies at the next matching; students' views are unchanged

    async def _host_set_sound(self, room: Room, content: Payload) -> None:
        enabled = content.get("enabled")
        if not isinstance(enabled, bool):
            raise DomainError(ErrorCode.INVALID_INPUT)
        async with room.lock:
            room.set_sound(enabled)

    async def _host_set_timer(self, room: Room, content: Payload) -> Scope:
        async with room.lock:
            room.set_timer_settings(content.get("autoStart"), content.get("seconds"))
        return frozenset()

    async def _host_timer_start(self, room: Room, content: Payload) -> None:
        async with room.lock:
            room.start_timer(content.get("seconds"))

    async def _host_timer_extend(self, room: Room, content: Payload) -> None:
        async with room.lock:
            room.extend_timer(content.get("seconds"))

    async def _host_timer_stop(self, room: Room, content: Payload) -> None:
        async with room.lock:
            room.stop_timer()

    async def _host_set_recheck(self, room: Room, content: Payload) -> None:
        enabled = content.get("enabled")
        if not isinstance(enabled, bool):
            raise DomainError(ErrorCode.INVALID_INPUT)
        async with room.lock:
            room.set_recheck(enabled)

    async def _host_set_avoid_repeat(self, room: Room, content: Payload) -> Scope:
        enabled = content.get("enabled")
        if not isinstance(enabled, bool):
            raise DomainError(ErrorCode.INVALID_INPUT)
        async with room.lock:
            room.set_avoid_repeat(enabled)
        return frozenset()  # applies at the next matching; students' views are unchanged

    # Calls are a queue: one call changing moves every other calling group's place, so
    # everyone is considered (only connections whose own view changed get a push).
    async def _host_help_resolve(self, room: Room, content: Payload) -> None:
        async with room.lock:
            room.resolve_help(content.get("groupNo"))

    def _take_chat_token(self) -> None:
        if not self._chat_bucket.allow():
            raise DomainError(
                ErrorCode.RATE_LIMITED, "メッセージの送りすぎです。少し待ってから送ってね。"
            )

    # ---------------------------------------------------------- student actions

    def _my_id(self) -> str:
        if self.student_id is None:
            raise DomainError(ErrorCode.UNAUTHORIZED)
        return self.student_id

    async def _student_answer(self, room: Room, content: Payload) -> None:
        choice = parse_choice(content.get("choice"))
        if choice is None:
            raise DomainError(ErrorCode.INVALID_INPUT, "選択肢が正しくありません。")
        async with room.lock:
            room.answer(self._my_id(), choice)

    # Group-local mutations only reach that group (and the host): with 25 groups this
    # avoids rebuilding ~50 views for every chat message.
    async def _student_group_done(self, room: Room, content: Payload) -> Scope:
        async with room.lock:
            was_calling = room.help_order()
            room.group_done(self._my_id())
            queue_moved = room.help_order() != was_calling
        return None if queue_moved else room.mates_of(self._my_id())

    async def _student_chat_send(self, room: Room, content: Payload) -> Scope:
        self._take_chat_token()
        async with room.lock:
            room.student_chat(self._my_id(), content.get("text"))
        return room.mates_of(self._my_id())

    async def _student_recheck(self, room: Room, content: Payload) -> Scope:
        choice = parse_choice(content.get("choice"))
        if choice is None:
            raise DomainError(ErrorCode.INVALID_INPUT, "選択肢が正しくありません。")
        if not self._recheck_bucket.allow():
            raise DomainError(ErrorCode.RATE_LIMITED, "少し待ってからもう一度えらんでね。")
        async with room.lock:
            room.recheck(self._my_id(), choice)
        return frozenset((self._my_id(),))  # partners never see each other's answers

    async def _student_help_call(self, room: Room, content: Payload) -> None:
        active = content.get("active")
        if not isinstance(active, bool):
            raise DomainError(ErrorCode.INVALID_INPUT)
        if active and not self._call_bucket.allow():
            raise DomainError(ErrorCode.RATE_LIMITED, "先生をよぶのは少し待ってからにしてね。")
        async with room.lock:
            room.call_teacher(self._my_id(), active)

    async def _student_rename(self, room: Room, content: Payload) -> None:
        async with room.lock:
            room.rename(self._my_id(), content.get("name"))

    # ----------------------------------------------------------- hub callbacks
    # Called synchronously by the hub: they only schedule work.

    def on_changed(self, students: frozenset[str] | None) -> None:
        if self.role is None or self._closing:
            return
        if self.role == "student" and students is not None and self.student_id not in students:
            return
        if self._flush_task is None or self._flush_task.done():
            self._flush_task = asyncio.create_task(self._flush_later())

    def on_closed(self) -> None:
        self._spawn(self._terminal({"type": "room_closed"}))

    def on_removed(self, student_id: str) -> None:
        if self.role == "student" and student_id == self.student_id:
            self.student_id = None  # no presence bookkeeping for a removed seat
            self._spawn(self._terminal({"type": "removed"}))

    def _spawn(self, coro: Coroutine[Any, Any, None]) -> None:
        task = asyncio.create_task(coro)
        self._tasks.add(task)
        task.add_done_callback(self._tasks.discard)

    # ------------------------------------------------------------------ outbound

    async def _flush_later(self) -> None:
        await asyncio.sleep(COALESCE_SECONDS)
        if self._closing:
            return
        room = store.get(self.code)
        if room is not None:
            await self._send_state(room)

    async def _send_state(self, room: Room) -> None:
        if self._closing:
            return
        if self.role == "host":
            view: object = teacher_view(room, self._watch_group)
        elif self.role == "student" and self.student_id is not None:
            view = student_view(room, self.student_id)
        else:
            return
        serialized = json.dumps(view, ensure_ascii=False, separators=(",", ":"))
        if serialized == self._last_sent_view:
            return
        self._last_sent_view = serialized
        await self.send(text_data=f'{{"type":"state","rev":{room.rev},"view":{serialized}}}')

    def _broadcast(self, students: frozenset[str] | None = None) -> None:
        hub.changed(self.code, students)

    async def _send_error(
        self, req_id: str | None, code: ErrorCode, message: str | None = None
    ) -> None:
        payload: Payload = {
            "type": "error",
            "code": code.value,
            "message": message or ERROR_MESSAGES[code],
        }
        if req_id is not None:
            payload["reqId"] = req_id
        with contextlib.suppress(Exception):
            await self.send_json(payload)

    async def _reject(
        self,
        code: ErrorCode,
        close_code: int,
        req_id: str | None,
        message: str | None = None,
    ) -> None:
        await self._send_error(req_id, code, message)
        self._closing = True
        await self.close(code=close_code)

    async def _terminal(self, message: Payload) -> None:
        if self._closing:
            return
        with contextlib.suppress(Exception):
            await self.send_json(message)
        self._closing = True
        await self.close(code=CLOSE_GONE)
