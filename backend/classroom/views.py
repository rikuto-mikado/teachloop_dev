"""REST endpoints. Async so they run on the same event loop as the room state."""

from __future__ import annotations

import logging

from django.http import HttpRequest, JsonResponse
from django.views.decorators.http import require_GET, require_POST, require_safe

from .hub import hub
from .protocol import (
    ERROR_MESSAGES,
    MAX_PARTICIPANTS,
    CreateRoomResponse,
    ErrorCode,
    ErrorResponse,
    RoomLookupResponse,
)
from .ratelimit import (
    client_ip_from_headers,
    room_creation_limiter,
    room_lookup_limiter,
    room_miss_limiter,
)
from .store import DomainError, store
from .validators import is_room_code, is_student_id

logger = logging.getLogger(__name__)

_STATUS_FOR_CODE: dict[ErrorCode, int] = {
    ErrorCode.ROOM_NOT_FOUND: 404,
    ErrorCode.RATE_LIMITED: 429,
    ErrorCode.ROOM_LIMIT_REACHED: 503,
    ErrorCode.INVALID_INPUT: 400,
}


def _error(code: ErrorCode, message: str | None = None) -> JsonResponse:
    body = ErrorResponse(error={"code": code, "message": message or ERROR_MESSAGES[code]})
    return JsonResponse(body, status=_STATUS_FOR_CODE.get(code, 400))


def _client_ip(request: HttpRequest) -> str:
    headers = {
        "cf-connecting-ip": request.META.get("HTTP_CF_CONNECTING_IP", ""),
        "x-forwarded-for": request.META.get("HTTP_X_FORWARDED_FOR", ""),
    }
    return client_ip_from_headers(headers, request.META.get("REMOTE_ADDR"))


def _notify_expired() -> None:
    for room in store.sweep():
        hub.closed(room.code)


@require_safe
async def health(request: HttpRequest) -> JsonResponse:
    return JsonResponse({"ok": True})


@require_POST
async def create_room(request: HttpRequest) -> JsonResponse:
    ip = _client_ip(request)
    if not room_creation_limiter.allow(ip):
        wait = room_creation_limiter.retry_after(ip)
        minutes = max(1, -(-wait // 60))
        response = _error(
            ErrorCode.RATE_LIMITED,
            f"部屋の作成が短い時間に集中しています。約{minutes}分後にもう一度お試しください。",
        )
        response["Retry-After"] = str(wait)
        return response
    _notify_expired()
    try:
        room = store.create()
    except DomainError as exc:
        return _error(exc.code, exc.message)
    logger.info("room created (live rooms: %d)", len(store))
    return JsonResponse(
        CreateRoomResponse(roomCode=room.code, hostToken=room.host_token), status=201
    )


@require_GET
async def room_lookup(request: HttpRequest, code: str) -> JsonResponse:
    ip = _client_ip(request)
    # A client that has guessed too many wrong codes is refused before the lookup, so the
    # answer cannot leak whether its next guess exists.
    if not room_miss_limiter.has_tokens(ip) or not room_lookup_limiter.allow(ip):
        return _error(ErrorCode.RATE_LIMITED)
    room = store.get(code) if is_room_code(code) else None
    if room is None:
        room_miss_limiter.allow(ip)
        return _error(ErrorCode.ROOM_NOT_FOUND)

    body = RoomLookupResponse(
        exists=True,
        isLocked=room.is_locked,
        participantCount=len(room.participants),
        maxParticipants=MAX_PARTICIPANTS,
        status=room.status,
    )
    student_id = request.GET.get("studentId")
    if student_id is not None:
        body["isRegistered"] = is_student_id(student_id) and student_id in room.participants
    return JsonResponse(body)
