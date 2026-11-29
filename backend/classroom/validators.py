"""Input sanitization & validation. Client-side validation is UX only."""

from __future__ import annotations

import re
import unicodedata
from typing import Literal

from .protocol import CHAT_MAX_LEN, CHOICES, NAME_MAX_LEN, TITLE_MAX_LEN, Choice

STUDENT_ID_RE = re.compile(r"^[A-Za-z0-9_-]{4,64}$")  # same as the prototype's cleanId_
ROOM_CODE_RE = re.compile(r"^[0-9]{6}$")
HOST_TOKEN_RE = re.compile(r"^[A-Za-z0-9_-]{20,128}$")
PARTICIPANT_ID_RE = re.compile(r"^[a-f0-9]{8,32}$")
PLAN_ITEM_ID_RE = re.compile(r"^[A-Za-z0-9_-]{1,32}$")

_WHITESPACE_CONTROLS = re.compile(r"[\r\n\t]")
# C0/C1 controls, zero-width & bidi overrides that could garble a projector view.
_INVISIBLE = re.compile(r"[\x00-\x1f\x7f-\x9f\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff]")


def clean_text(value: object, max_len: int, form: Literal["NFC", "NFKC"] = "NFKC") -> str:
    """Port of the prototype's ``cleanText_`` (minus spreadsheet formula escaping).

    NFKC normalize → tabs/newlines to spaces → drop other controls → trim → truncate.
    """
    if not isinstance(value, str):
        return ""
    text = unicodedata.normalize(form, value)
    text = _WHITESPACE_CONTROLS.sub(" ", text)
    text = _INVISIBLE.sub("", text)
    text = text.strip()
    return text[:max_len].strip()


def clean_name(value: object) -> str:
    return clean_text(value, NAME_MAX_LEN)


def clean_title(value: object) -> str:
    return clean_text(value, TITLE_MAX_LEN)


def clean_chat(value: object) -> str:
    # NFC, not NFKC: keep what the student typed (full-width ！？ stay full-width).
    return clean_text(value, CHAT_MAX_LEN, form="NFC")


def is_student_id(value: object) -> bool:
    return isinstance(value, str) and STUDENT_ID_RE.fullmatch(value) is not None


def is_room_code(value: object) -> bool:
    return isinstance(value, str) and ROOM_CODE_RE.fullmatch(value) is not None


def is_host_token(value: object) -> bool:
    return isinstance(value, str) and HOST_TOKEN_RE.fullmatch(value) is not None


def is_participant_id(value: object) -> bool:
    return isinstance(value, str) and PARTICIPANT_ID_RE.fullmatch(value) is not None


def is_plan_item_id(value: object) -> bool:
    return isinstance(value, str) and PLAN_ITEM_ID_RE.fullmatch(value) is not None


def parse_choice(value: object) -> Choice | None:
    for choice in CHOICES:
        if value == choice:
            return choice
    return None
