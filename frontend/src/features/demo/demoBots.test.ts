import { describe, expect, it } from 'vitest';
import { DEMO_BOT_COUNT, demoPersona, demoStudentId, pickChoice, pickRecheck } from './demoBots';
import { demoCheckAt, demoClassWideCheckAt, demoGroupCalls } from './demoTiming';

describe('demo bots', () => {
  it('fill a 30-student class, with a few (not all) groups calling the teacher', () => {
    expect(DEMO_BOT_COUNT).toBe(30);
    const calls = Array.from({ length: 12 }, (_, i) => i + 1).filter(demoGroupCalls);
    expect(calls).toEqual([1, 4, 7, 10]);
  });

  it('check off one by one, the leader first, so the teacher sees 1/2 before done', () => {
    const rolls = [0, 0.37, 0.999];
    for (const talked of [0, 18_000]) {
      const latestLeader = Math.max(...rolls.map((r) => demoCheckAt(talked, true, r)));
      const earliestFollower = Math.min(...rolls.map((r) => demoCheckAt(talked, false, r)));
      // A visible gap (≥ 2.5 s) between the first tap and the rest.
      expect(earliestFollower - latestLeader).toBeGreaterThanOrEqual(2500);
      if (talked > 0) expect(demoCheckAt(talked, true, 0)).toBeGreaterThan(talked);
    }
    const wide = rolls.map(demoClassWideCheckAt);
    expect(new Set(wide).size).toBe(rolls.length); // staggered, never all at once
    expect(Math.min(...wide)).toBeGreaterThan(10_000);
  });

  it('come in three tones, mixed through the class', () => {
    const personas = Array.from({ length: DEMO_BOT_COUNT }, (_, i) => demoPersona(i));
    for (const p of ['casual', 'polite', 'thoughtful'] as const) {
      expect(personas.filter((x) => x === p).length).toBe(10);
    }
    // Neighbours (who often end up in the same group) do not share a tone.
    expect(personas.every((p, i) => i === 0 || p !== personas[i - 1])).toBe(true);
  });

  it('use student ids the server accepts', () => {
    expect(demoStudentId('k3j9x0a1b2c3', 7)).toMatch(/^[A-Za-z0-9_-]{4,64}$/);
  });

  it('answer according to their skill', () => {
    const rolls = Array.from({ length: 100 }, (_, i) => i / 100);
    const share = (skill: number, choice: string) =>
      rolls.filter((r) => pickChoice(skill, r) === choice).length;
    expect(share(0.9, 'ok')).toBeGreaterThan(share(0.1, 'ok'));
    expect(share(0.1, 'help')).toBeGreaterThan(share(0.9, 'help'));
    // Every kind of answer appears at some skill level, so matching has something to do.
    expect(share(0.5, 'unsure')).toBeGreaterThan(0);
  });

  it('mostly understand better after teaching (もう一回チェック), never worse', () => {
    const rolls = Array.from({ length: 100 }, (_, i) => i / 100);
    const rank = { help: 0, unsure: 1, ok: 2 } as const;
    for (const first of ['ok', 'unsure', 'help'] as const) {
      for (const skill of [0.1, 0.5, 0.9]) {
        const after = rolls.map((r) => pickRecheck(first, skill, r));
        expect(after.every((a) => rank[a] >= rank[first])).toBe(true);
        if (first !== 'ok') expect(after.filter((a) => a !== first).length).toBeGreaterThan(50);
      }
    }
  });
});
