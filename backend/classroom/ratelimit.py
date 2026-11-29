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


# Room creation: a burst of 30, then one more every minute (≤ 60 / hour). Generous on
# purpose: a whole school often shares one public IP, and every demo creates a room.
# The real guard against filling memory is MAX_ROOMS.
room_creation_limiter = KeyedRateLimiter(capacity=30, period_seconds=30 * 60)
# Lookups are generous: a whole school can share one public IP, and 40 students joining
# at once must never be throttled.
room_lookup_limiter = KeyedRateLimiter(capacity=120, period_seconds=60)
# Unknown room codes, via REST *or* WebSocket hello: this is what stops code enumeration.
room_miss_limiter = KeyedRateLimiter(capacity=30, period_seconds=60)

WS_MESSAGES_PER_SECOND = 20
