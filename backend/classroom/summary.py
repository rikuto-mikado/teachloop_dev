"""Port of ``buildSessionSummary_``: per-round totals of the current session."""

from __future__ import annotations

from typing import TYPE_CHECKING

from .protocol import RoundSummary, SessionSummary

if TYPE_CHECKING:
    from .store import Room


def build_summary(room: Room) -> SessionSummary:
    rounds = sorted(room.history, key=lambda r: r["round"])
    return SessionSummary(
        totalJoined=len(room.participants),
        roundCount=len(rounds),
        rounds=[RoundSummary(**r) for r in rounds],
    )
