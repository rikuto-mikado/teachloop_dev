import { describe, expect, it } from 'vitest';
import { countdownAt, formatClock, formatDuration } from './countdown';

describe('countdown', () => {
  it('formats the clock, rounding up', () => {
    expect(formatClock(125_000)).toBe('2:05');
    expect(formatClock(59_001)).toBe('1:00');
    expect(formatClock(1)).toBe('0:01');
    expect(formatClock(0)).toBe('0:00');
    expect(formatClock(-5000)).toBe('0:00');
  });

  it('formats durations in Japanese', () => {
    expect(formatDuration(180)).toBe('3分');
    expect(formatDuration(90)).toBe('1分30秒');
    expect(formatDuration(45)).toBe('45秒');
  });

  it('computes remaining time on the server clock', () => {
    const timer = { endsAt: 100_000, durationSec: 60 };
    expect(countdownAt(timer, 70_000)).toEqual({
      remainingMs: 30_000,
      fraction: 0.5,
      expired: false,
    });
    expect(countdownAt(timer, 120_000)).toEqual({ remainingMs: 0, fraction: 0, expired: true });
  });
});
