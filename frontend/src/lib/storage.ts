/**
 * localStorage wrapper. Every access is guarded: private browsing, blocked storage or
 * quota errors must never break the app — we just lose the convenience.
 */

const PREFIX = 'teachloop.';

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(PREFIX + key);
  } catch {
    return null;
  }
}

function write(key: string, value: string | null): void {
  try {
    if (value === null) window.localStorage.removeItem(PREFIX + key);
    else window.localStorage.setItem(PREFIX + key, value);
  } catch {
    /* storage unavailable — ignore */
  }
}

function readRecord(key: string): Record<string, string> {
  const raw = read(key);
  if (!raw) return {};
  try {
    const parsed: unknown = JSON.parse(raw);
    if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof v === 'string') out[k] = v;
    }
    return out;
  } catch {
    return {};
  }
}

function writeRecordEntry(key: string, entry: string, value: string | null, keep = 20): void {
  const entries = Object.entries(readRecord(key)).filter(([k]) => k !== entry);
  if (value !== null) entries.push([entry, value]);
  // Keep only the newest entries (insertion order) so storage never grows unbounded.
  entries.splice(0, Math.max(0, entries.length - keep));
  write(key, JSON.stringify(Object.fromEntries(entries)));
}

const STUDENT_ID_RE = /^[A-Za-z0-9_-]{4,64}$/;

function newStudentId(): string {
  const random =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID().replace(/-/g, '')
      : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;
  return `st_${random}`;
}

export const storage = {
  /** One stable id per device/browser. Kept across rooms. */
  studentId(): string {
    const existing = read('studentId');
    if (existing && STUDENT_ID_RE.test(existing)) return existing;
    const id = newStudentId();
    write('studentId', id);
    return id;
  },

  lastName(): string {
    return read('lastName') ?? '';
  },
  setLastName(name: string): void {
    write('lastName', name);
  },

  hostToken(roomCode: string): string | null {
    return readRecord('hostTokens')[roomCode] ?? null;
  },
  setHostToken(roomCode: string, token: string): void {
    writeRecordEntry('hostTokens', roomCode, token);
  },
  forgetHostToken(roomCode: string): void {
    writeRecordEntry('hostTokens', roomCode, null);
  },

  /** Name this device joined a room with (membership marker). */
  joinedName(roomCode: string): string | null {
    return readRecord('joinedRooms')[roomCode] ?? null;
  },
  setJoinedName(roomCode: string, name: string): void {
    writeRecordEntry('joinedRooms', roomCode, name);
  },
  forgetJoined(roomCode: string): void {
    writeRecordEntry('joinedRooms', roomCode, null);
  },

  /** Rooms created as a demo (bots run in the host console). */
  isDemo(roomCode: string): boolean {
    return readRecord('demoRooms')[roomCode] !== undefined;
  },
  setDemo(roomCode: string, state: 'new' | 'seeded'): void {
    writeRecordEntry('demoRooms', roomCode, state, 5);
  },
  demoState(roomCode: string): 'new' | 'seeded' | null {
    const value = readRecord('demoRooms')[roomCode];
    return value === 'new' || value === 'seeded' ? value : null;
  },
  /** The demo's language, fixed when it was created (questions, bots' names and chat). */
  demoLang(roomCode: string): 'ja' | 'en' {
    return readRecord('demoLangs')[roomCode] === 'en' ? 'en' : 'ja';
  },
  setDemoLang(roomCode: string, lang: 'ja' | 'en'): void {
    writeRecordEntry('demoLangs', roomCode, lang, 5);
  },
  forgetDemo(roomCode: string): void {
    writeRecordEntry('demoRooms', roomCode, null);
    writeRecordEntry('demoLangs', roomCode, null);
    writeRecordEntry('demoSeeds', roomCode, null);
  },
  /** Random per demo room: the simulated students' ids must not be guessable. */
  demoSeed(roomCode: string): string {
    const existing = readRecord('demoSeeds')[roomCode];
    if (existing && /^[a-z0-9]{12}$/.test(existing)) return existing;
    const seed = newStudentId()
      .replace(/[^a-z0-9]/g, '')
      .slice(-12)
      .padStart(12, '0');
    writeRecordEntry('demoSeeds', roomCode, seed, 5);
    return seed;
  },

  /** This device's sound effects preference (on unless turned off). */
  soundOn(): boolean {
    return read('sound') !== '0';
  },
  setSoundOn(on: boolean): void {
    write('sound', on ? '1' : '0');
  },

  privacy(): boolean {
    return read('privacy') === '1';
  },
  setPrivacy(on: boolean): void {
    write('privacy', on ? '1' : '0');
  },
};
