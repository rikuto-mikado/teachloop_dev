import { describe, expect, it } from 'vitest';
import { DEMO_BOT_COUNT, demoGroupCalls, demoStudentId, pickChoice, pickRecheck } from './demoBots';

describe('demo bots', () => {
  it('fill a 30-student class, with a few (not all) groups calling the teacher', () => {
    expect(DEMO_BOT_COUNT).toBe(30);
    const calls = Array.from({ length: 12 }, (_, i) => i + 1).filter(demoGroupCalls);
    expect(calls).toEqual([1, 4, 7, 10]);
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

describe('demo conversations', () => {
  it('keeps the fixed questions within the title limit', async () => {
    const { demoPlan } = await import('./demoScript');
    for (const lang of ['ja', 'en'] as const) {
      expect(demoPlan(lang)).toHaveLength(3);
      for (const q of demoPlan(lang)) expect(q.length).toBeLessThanOrEqual(40);
    }
  });

  it('times every line in order, the same for every bot, and skips missing speakers', async () => {
    const { scriptFor, timeline } = await import('./demoScript');
    const lines = scriptFor('数学I 教科書p.42 問題5を解こう', true, 'ja');
    const all = timeline(lines, 'g1', () => true);
    expect(all.length).toBe(lines.length);
    const times = all.map((l) => l.at);
    expect(times).toEqual([...times].sort((a, b) => a - b));
    expect(new Set(times).size).toBe(times.length);
    expect(timeline(lines, 'g1', () => true)).toEqual(all); // deterministic
    const pair = timeline(lines, 'g1', (l) => l.slot === 0); // no second learner
    expect(pair.every((l) => l.slot === 0)).toBe(true);
    expect(pair.length).toBeLessThan(all.length);
  });

  it('uses a matching script per question and a generic one otherwise', async () => {
    const { scriptFor } = await import('./demoScript');
    expect(
      scriptFor('地震に備えて避難グッズをそろえる大切さを考えよう', true, 'ja')[0]?.text,
    ).toContain('避難グッズ');
    expect(scriptFor('自由な問題', false, 'ja').length).toBeGreaterThan(2);
  });

  it('follows the question’s language, whatever the UI language is', async () => {
    const { demoPlan, scriptFor } = await import('./demoScript');
    const [enFirst] = demoPlan('en');
    expect(scriptFor(enFirst ?? '', true, 'ja')[0]?.text).toMatch(/part \(2\)/);
    const [jaFirst] = demoPlan('ja');
    expect(scriptFor(jaFirst ?? '', true, 'en')[0]?.text).toContain('問題5');
    expect(scriptFor('Free question', true, 'en')[0]?.text).toMatch(/^[\x20-\x7e’]+$/);
    // Same structure in both languages, so role slots line up for every group.
    for (const [i, ja] of demoPlan('ja').entries()) {
      const en = demoPlan('en')[i] ?? '';
      for (const teaching of [true, false]) {
        const a = scriptFor(ja, teaching, 'ja').map((l) => `${l.role}#${l.slot}`);
        const b = scriptFor(en, teaching, 'en').map((l) => `${l.role}#${l.slot}`);
        expect(b).toEqual(a);
      }
    }
  });
});
