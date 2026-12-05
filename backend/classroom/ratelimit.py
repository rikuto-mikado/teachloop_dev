"""In-memory token-bucket rate limiting (single process, see CLAUDE.md §0)."""

from __future__ import annotations

import math
import time
from collections import OrderedDict
from collections.abc import Callable, Mapping


class TokenBucket:
    """Classic token bucket: ``capacity`` tokens, refilled continuously over ``period``."""

    __slots__ = ("_clock", "_rate", "_tokens", "_updated", "capacity")

    def __init__(
        self,
        capacity: float,
        period_seconds: float,
        clock: Callable[[], float] = time.monotonic,
    ) -> None:
        self.capacity = capacity
        self._rate = capacity / period_seconds
        self._clock = clock
        self._tokens = capacity
        self._updated = clock()

    def _refill(self) -> None:
        now = self._clock()
        self._tokens = min(self.capacity, self._tokens + (now - self._updated) * self._rate)
        self._updated = now

    def has_tokens(self, cost: float = 1.0) -> bool:
        """Whether ``allow`` would succeed, without spending anything."""
        self._refill()
        return self._tokens >= cost

    def seconds_until(self, cost: float = 1.0) -> float:
        """How long until ``allow`` would succeed (0 when it would now)."""
        self._refill()
        return max(0.0, (cost - self._tokens) / self._rate)

    def allow(self, cost: float = 1.0) -> bool:
        self._refill()
        if self._tokens >= cost:
            self._tokens -= cost
            return True
        return False


class KeyedRateLimiter:
    """One bucket per key (e.g. client IP), bounded in memory with LRU eviction."""

    def __init__(
        self,
        capacity: float,
        period_seconds: float,
        max_keys: int = 20_000,
        clock: Callable[[], float] = time.monotonic,
    ) -> None:
        self._capacity = capacity
        self._period = period_seconds
        self._max_keys = max_keys
        self._clock = clock
        self._buckets: OrderedDict[str, TokenBucket] = OrderedDict()

    def allow(self, key: str) -> bool:
        bucket = self._buckets.get(key)
        if bucket is None:
            bucket = TokenBucket(self._capacity, self._period, self._clock)
            self._buckets[key] = bucket
            if len(self._buckets) > self._max_keys:
                self._buckets.popitem(last=False)
        else:
            self._buckets.move_to_end(key)
        return bucket.allow()

    def has_tokens(self, key: str) -> bool:
        bucket = self._buckets.get(key)
        return bucket is None or bucket.has_tokens()

    def retry_after(self, key: str) -> int:
        """Whole seconds until ``key`` may act again (0 when it may now)."""
        bucket = self._buckets.get(key)
        return 0 if bucket is None else math.ceil(bucket.seconds_until())

    def reset(self) -> None:
        self._buckets.clear()


def client_ip_from_headers(headers: Mapping[str, str], fallback: str | None) -> str:
    """Best-effort client IP for rate limiting.

    ``CF-Connecting-IP`` first: when the request came through Cloudflare (Render's edge),
    Cloudflare overwrites it, so a client cannot forge it. Otherwise the first entry of
    ``X-Forwarded-For``, then the socket peer. Keys are lowercase header names.
    """
    cf_ip = headers.get("cf-connecting-ip", "").strip()
    if cf_ip:
        return cf_ip
    forwarded = headers.get("x-forwarded-for", "")
    if forwarded:
        first = forwarded.split(",")[0].strip()
        if first:
            return first
    return fallback or "unknown"


def client_ip_from_scope(scope: Mapping[str, object]) -> str:
    """``client_ip_from_headers`` for an ASGI scope (WebSocket connections)."""
    headers: dict[str, str] = {}
    raw_headers = scope.get("headers")
    if isinstance(raw_headers, (list, tuple)):
        for item in raw_headers:
            if isinstance(item, (list, tuple)) and len(item) == 2:
                name, value = item
                if isinstance(name, bytes) and isinstance(value, bytes):
                    headers[name.decode("latin-1").lower()] = value.decode("latin-1")
    client = scope.get("client")
    peer = client[0] if isinstance(client, (list, tuple)) and client else None
    return client_ip_from_headers(headers, peer if isinstance(peer, str) else None)


# School-scale, shared-NAT friendly rate limits (SPEC.md §4): a single school public IP
# often serves 3–5 classrooms (150–200 students) joining at the exact same minute.
#
# Room creation: 60 / 30 min per IP (burst of 60, then 1 every 30 s). Generous for
# multiple simultaneous classrooms and demos; MAX_ROOMS is the real memory guard.
room_creation_limiter = KeyedRateLimiter(capacity=60, period_seconds=30 * 60)
# Room pre-flight lookups: 300 / 60 s per IP — comfortably handles 150–200+ simultaneous
# joins plus reloads behind one school NAT.
room_lookup_limiter = KeyedRateLimiter(capacity=300, period_seconds=60)
# Unknown room codes, via REST *or* WebSocket hello: 60 / 60 s per IP — tolerates typos
# across multiple classes while keeping 6-digit brute-force enumeration infeasible.
room_miss_limiter = KeyedRateLimiter(capacity=60, period_seconds=60)

WS_MESSAGES_PER_SECOND = 20
