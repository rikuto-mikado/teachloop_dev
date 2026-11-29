from __future__ import annotations

from collections.abc import Iterator

import pytest

from classroom.ratelimit import room_creation_limiter, room_lookup_limiter, room_miss_limiter
from classroom.store import store


@pytest.fixture(autouse=True)
def _clean_global_state() -> Iterator[None]:
    store.clear()
    room_creation_limiter.reset()
    room_lookup_limiter.reset()
    room_miss_limiter.reset()
    yield
    store.clear()
    room_creation_limiter.reset()
    room_lookup_limiter.reset()
    room_miss_limiter.reset()
