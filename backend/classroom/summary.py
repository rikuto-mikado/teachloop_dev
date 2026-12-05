"""Port of ``buildSessionSummary_``: per-round totals of the current session.

Adds a per-student answer table (new; for the teacher's download).
"""

from __future__ import annotations

from typing import TYPE_CHECKING

from .protocol import Choice, OpenRecheck, RoundSummary, SessionSummary, StudentSummary

if TYPE_CHECKING:
    from .store import Room


def build_summary(room: Room) -> SessionSummary:
    rounds = sorted(room.history, key=lambda r: r["round"])
    column = {r["round"]: i for i, r in enumerate(rounds)}

    # Current participants in join order, then students who answered but have since left.
    order = list(room.participants)
    order += [sid for sid in room.records if sid not in room.participants]
    students: list[StudentSummary] = []
    for sid in order:
        entries = room.records.get(sid, [])
        participant = room.participants.get(sid)
        name = participant.name if participant else entries[-1].name
        choices: list[Choice | None] = [None] * len(rounds)
        rechecks: list[Choice | None] = [None] * len(rounds)
        for entry in entries:
            index = column.get(entry.round)
            if index is not None:
                choices[index] = entry.choice
                rechecks[index] = entry.recheck
        students.append(StudentSummary(name=name, choices=choices, rechecks=rechecks))

    open_recheck: OpenRecheck | None = None
    final = room.final_recheck_round
    if room.recheck_enabled and final is not None:
        title = next((r["title"] for r in rounds if r["round"] == final), None)
        # Count active participants who were grouped in the final round, plus anyone who
        # already submitted a recheck before being removed (removed students who did not
        # answer can no longer submit, so they must not hold openRecheck open forever).
        grouped = [
            e
            for sid, entries in room.records.items()
            for e in entries
            if e.round == final
            and e.group_no is not None
            and (sid in room.participants or e.recheck is not None)
        ]
        if title is not None and grouped:
            open_recheck = OpenRecheck(
                title=title,
                asked=len(grouped),
                answered=sum(1 for e in grouped if e.recheck is not None),
            )

    return SessionSummary(
        # Distinct students in the session (current participants + removed students with
        # archived answers) so totalJoined is never smaller than any round's answered count.
        totalJoined=len(students),
        roundCount=len(rounds),
        rounds=[RoundSummary(**r) for r in rounds],
        students=students,
        openRecheck=open_recheck,
    )
