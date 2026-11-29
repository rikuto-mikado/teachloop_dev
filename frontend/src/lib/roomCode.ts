const CODE_RE = /^[0-9]{6}$/;

export function isRoomCode(value: string | null | undefined): value is string {
  return typeof value === 'string' && CODE_RE.test(value);
}

/**
 * Extract a room code from a scanned QR payload: an invite URL (`…/join?room=482910`)
 * or a bare 6-digit code. Anything else → null.
 */
export function extractRoomCode(text: string): string | null {
  const trimmed = text.trim();
  if (isRoomCode(trimmed)) return trimmed;
  try {
    const url = new URL(trimmed);
    const room = url.searchParams.get('room');
    return isRoomCode(room) ? room : null;
  } catch {
    return null;
  }
}

/** Extract digits only: handles full-width digits (０-９), spaces and hyphens in pasted codes. */
export function normalizeDigits(input: string): string {
  return input
    .replace(/[０-９]/g, (d) => String.fromCharCode(d.charCodeAt(0) - 0xfee0))
    .replace(/\D/g, '');
}
