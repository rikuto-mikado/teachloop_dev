"""In-process fan-out of room events to live connections.

TeachLoop always runs as exactly one process (CLAUDE.md §0), so connections are notified
by direct method calls instead of a channel layer. Channels' InMemoryChannelLayer does a
full expiry scan on every receive and deep-copies every message, which made fan-out cost
grow with the square of the connection count under load.

Listeners must not block: each callback only schedules work on the event loop.
"""

from __future__ import annotations

from collections import defaultdict
from typing import Protocol


class Listener(Protocol):
    def on_changed(self, students: frozenset[str] | None) -> None:
        """Room state changed. ``students``: only these students are affected (the host
        always is); None = everyone."""

    def on_closed(self) -> None:
        """The room was closed or expired."""

    def on_removed(self, student_id: str) -> None:
        """A participant was removed by the host."""


class Hub:
    def __init__(self) -> None:
        self._listeners: defaultdict[str, set[Listener]] = defaultdict(set)

    def join(self, code: str, listener: Listener) -> None:
        self._listeners[code].add(listener)

    def leave(self, code: str, listener: Listener) -> None:
        listeners = self._listeners.get(code)
        if listeners is None:
            return
        listeners.discard(listener)
        if not listeners:
            del self._listeners[code]

    def count(self, code: str) -> int:
        return len(self._listeners.get(code, ()))

    # Iterate over a snapshot: callbacks may leave() synchronously.
    def changed(self, code: str, students: frozenset[str] | None = None) -> None:
        for listener in list(self._listeners.get(code, ())):
            listener.on_changed(students)

    def closed(self, code: str) -> None:
        for listener in list(self._listeners.get(code, ())):
            listener.on_closed()

    def removed(self, code: str, student_id: str) -> None:
        for listener in list(self._listeners.get(code, ())):
            listener.on_removed(student_id)


hub = Hub()
