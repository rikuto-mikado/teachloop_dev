import { useEffect, useState } from 'react';
import type { TimerView } from '@/types/protocol';

/** "2:05" from milliseconds (rounded up, so "0:00" appears only when time is really up). */
export function formatClock(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

/** "3分" / "1分30秒" / "45秒" */
export function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  if (m === 0) return `${s}秒`;
  return s === 0 ? `${m}分` : `${m}分${s}秒`;
}

export interface Countdown {
  remainingMs: number;
  /** Remaining share of the whole duration, 1 → 0. */
  fraction: number;
  expired: boolean;
}

export function countdownAt(timer: TimerView, serverNow: number): Countdown {
  const remainingMs = Math.max(0, timer.endsAt - serverNow);
  const totalMs = Math.max(1, timer.durationSec * 1000);
  return {
    remainingMs,
    fraction: Math.min(1, remainingMs / totalMs),
    expired: remainingMs <= 0,
  };
}

/**
 * Live countdown for a server timer. `clockOffset` (server − local, from `welcome`)
 * keeps every device on the same second. Ticks only while a timer is running.
 */
export function useCountdown(timer: TimerView | null, clockOffset: number): Countdown | null {
  const [now, setNow] = useState(() => Date.now());
  const endsAt = timer?.endsAt ?? null;

  useEffect(() => {
    if (endsAt === null) return;
    let id: ReturnType<typeof setTimeout>;
    const tick = () => {
      const current = Date.now();
      setNow(current);
      if (endsAt - (current + clockOffset) <= 0) return; // stop once it has run out
      // Wake just after the next whole second of the *remaining* time, so digits flip on time.
      const remaining = endsAt - (current + clockOffset);
      id = setTimeout(tick, (remaining % 1000) + 15);
    };
    tick();
    return () => clearTimeout(id);
  }, [endsAt, clockOffset]);

  return timer ? countdownAt(timer, now + clockOffset) : null;
}

/**
 * Server time ("now" on the server clock), refreshed every `intervalMs` while `active`.
 * For coarse displays such as "2分前"; not for second-accurate countdowns.
 */
export function useServerNow(active: boolean, clockOffset: number, intervalMs = 10_000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0); // fresh as soon as it becomes active
    const id = setInterval(tick, intervalMs);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, [active, intervalMs]);
  return now + clockOffset;
}
