from __future__ import annotations

import json

import pytest
from django.test import AsyncClient

from classroom.ratelimit import room_lookup_limiter
from classroom.store import store

pytestmark = pytest.mark.asyncio


async def test_health() -> None:
    client = AsyncClient()
    res = await client.get("/api/health/")
    assert res.status_code == 200
    assert res.json()["ok"] is True

    head = await client.head("/api/health/")
    assert head.status_code == 200
    assert head.content == b""

    post = await client.post("/api/health/")
    assert post.status_code == 405


async def test_create_and_lookup_room() -> None:
    client = AsyncClient()
    res = await client.post("/api/rooms/")
    assert res.status_code == 201
    body = res.json()
    assert len(body["roomCode"]) == 6
    assert len(body["hostToken"]) >= 40

    res = await client.get(f"/api/rooms/{body['roomCode']}/", {"studentId": "abcd1234"})
    assert res.status_code == 200
    data = res.json()
    assert data == {
        "exists": True,
        "isLocked": False,
        "participantCount": 0,
        "maxParticipants": 50,
        "status": "WAITING",
        "isRegistered": False,
    }
    assert "hostToken" not in json.dumps(data)


async def test_lookup_not_found() -> None:
    res = await AsyncClient().get("/api/rooms/000000/")
    assert res.status_code == 404
    assert res.json()["error"]["code"] == "ROOM_NOT_FOUND"
    res = await AsyncClient().get("/api/rooms/abc/")
    assert res.status_code == 404


async def test_create_rate_limit() -> None:
    client = AsyncClient()
    # School-scale limit: 60 rooms / 30 min per IP.
    for _ in range(60):
        assert (await client.post("/api/rooms/")).status_code == 201
    res = await client.post("/api/rooms/")
    assert res.status_code == 429
    assert res.json()["error"]["code"] == "RATE_LIMITED"
    # It says how long to wait (one more room is allowed every 30 s, rounded up to 1 min).
    assert res.json()["error"]["message"] == (
        "部屋の作成が短い時間に集中しています。約1分後にもう一度お試しください。"
    )
    assert 0 < int(res["Retry-After"]) <= 30
    # A different client IP is unaffected.
    res = await client.post("/api/rooms/", headers={"X-Forwarded-For": "203.0.113.9"})
    assert res.status_code == 201
    assert len(store) == 61


async def test_lookup_rate_limit() -> None:
    client = AsyncClient()
    # School-scale miss limit: 60 / 60 s per IP.
    statuses = [(await client.get("/api/rooms/123456/")).status_code for _ in range(61)]
    assert statuses[:60] == [404] * 60
    assert statuses[60] == 429


async def test_cors_headers_for_frontend() -> None:
    res = await AsyncClient().get("/api/health/", headers={"Origin": "http://localhost:5173"})
    assert res.headers["Access-Control-Allow-Origin"] == "http://localhost:5173"
    res = await AsyncClient().get("/api/health/", headers={"Origin": "https://evil.example"})
    assert "Access-Control-Allow-Origin" not in res.headers


async def test_lookups_of_a_live_room_are_not_throttled_like_misses(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    # School-scale live lookup limit: 300 / 60 s per IP (3–5 classes joining at once).
    # Freeze the bucket clock so tokens do not refill during the 301 sequential requests.
    monkeypatch.setattr(room_lookup_limiter, "_clock", lambda: 1_000.0)
    client = AsyncClient()
    code = (await client.post("/api/rooms/")).json()["roomCode"]
    statuses = [(await client.get(f"/api/rooms/{code}/")).status_code for _ in range(301)]
    assert statuses[:300] == [200] * 300
    assert statuses[300] == 429


async def test_misses_block_further_lookups_even_of_live_rooms() -> None:
    client = AsyncClient()
    code = (await client.post("/api/rooms/")).json()["roomCode"]
    for _ in range(60):
        await client.get("/api/rooms/123456/")
    # Out of miss tokens: the client can no longer tell live codes from dead ones.
    assert (await client.get(f"/api/rooms/{code}/")).status_code == 429


async def test_cf_connecting_ip_takes_precedence_over_forwarded_for() -> None:
    client = AsyncClient()
    for i in range(60):
        # A forged, changing X-Forwarded-For does not escape the limit.
        await client.get(
            "/api/rooms/123456/",
            headers={"CF-Connecting-IP": "198.51.100.7", "X-Forwarded-For": f"10.0.0.{i}"},
        )
    res = await client.get(
        "/api/rooms/123456/",
        headers={"CF-Connecting-IP": "198.51.100.7", "X-Forwarded-For": "10.0.0.250"},
    )
    assert res.status_code == 429


async def test_health_reveals_nothing_about_rooms() -> None:
    await AsyncClient().post("/api/rooms/")
    assert (await AsyncClient().get("/api/health/")).json() == {"ok": True}
