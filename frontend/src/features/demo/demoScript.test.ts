import { describe, expect, it } from 'vitest';
import { CHAT_MAX_LEN } from '@/types/protocol';
import type {
  Banks,
  DemoContent,
  Line,
  QuestionPack,
  SquadScript,
  StuckScript,
} from './content/types';
import { EN } from './content/en';
import { JA } from './content/ja';
import { demoPlan, demoQuestion } from './demoPlan';
import { dialogueFor, squadScriptFor, timeline, topicFor, type Dialogue } from './demoScript';
import { demoGroupAsksSquad, demoGroupCalls } from './demoTiming';

const packs = (c: DemoContent): QuestionPack[] => [...c.questions, c.fallback];
const shape = (lines: readonly Line[]) => lines.map((l) => `${l.role}#${l.slot}`);
const stuckShape = (s: StuckScript) => [shape(s.before), shape(s.afterTeacher), shape(s.afterSelf)];
const squadShape = (s: SquadScript) => [
  shape(s.before),
  s.coach.length,
  shape(s.afterHelper),
  shape(s.afterSelf),
];
const squadLines = (s: SquadScript) => [
  ...[...s.before, ...s.afterHelper, ...s.afterSelf].map((l) => l.text),
  ...s.coach,
];
const text = (d: Dialogue) =>
  d.kind === 'plain'
    ? d.lines.map((l) => l.text).join('/')
    : d.script.before.map((l) => l.text).join('/');

function allLines(pack: QuestionPack): string[] {
  const { scripts, steps, openings } = pack;
  return [
    ...scripts.teaching.flat(),
    ...scripts.checking.flat(),
    ...[...scripts.stuckTeaching, ...scripts.stuckChecking].flatMap((s) => [
      ...s.before,
      ...s.afterTeacher,
      ...s.afterSelf,
    ]),
  ]
    .map((l) => l.text)
    .concat(
      [...scripts.squadTeaching, ...scripts.squadChecking].flatMap(squadLines),
      steps.flatMap((s) => [...s.hint, ...s.steer, ...s.ask, ...s.got, ...s.status]),
      openings.teach,
      openings.learn,
      openings.share,
      pack.stuckPoint,
      pack.sharePoint,
      pack.correct,
      pack.wrong,
    );
}

describe('demo plan', () => {
  it('keeps the fixed questions within the title limit and finds them again', () => {
    for (const lang of ['ja', 'en'] as const) {
      expect(demoPlan(lang)).toHaveLength(3);
      for (const [i, q] of demoPlan(lang).entries()) {
        expect(q.length).toBeLessThanOrEqual(40);
        expect(demoQuestion(q)).toEqual({ index: i, lang });
      }
    }
    expect(demoQuestion('自由な問題')).toBeNull();
  });
});

describe('demo content', () => {
  it('has enough variants per question: 4 teaching, 3 checking, 2 + 2 stuck', () => {
    for (const content of [JA, EN]) {
      for (const { scripts } of content.questions) {
        expect(scripts.teaching).toHaveLength(4);
        expect(scripts.checking).toHaveLength(3);
        expect(scripts.stuckTeaching).toHaveLength(2);
        expect(scripts.stuckChecking).toHaveLength(2);
        expect(scripts.squadTeaching).toHaveLength(2);
        expect(scripts.squadChecking.length).toBeGreaterThanOrEqual(1);
      }
    }
  });

  it('mirrors Japanese and English line by line (same role slots, same pools)', () => {
    for (const [i, ja] of packs(JA).entries()) {
      const en = packs(EN)[i];
      if (!en) throw new Error('missing English pack');
      expect(en.scripts.teaching.map(shape)).toEqual(ja.scripts.teaching.map(shape));
      expect(en.scripts.checking.map(shape)).toEqual(ja.scripts.checking.map(shape));
      expect(en.scripts.stuckTeaching.map(stuckShape)).toEqual(
        ja.scripts.stuckTeaching.map(stuckShape),
      );
      expect(en.scripts.stuckChecking.map(stuckShape)).toEqual(
        ja.scripts.stuckChecking.map(stuckShape),
      );
      expect(en.scripts.squadTeaching.map(squadShape)).toEqual(
        ja.scripts.squadTeaching.map(squadShape),
      );
      expect(en.scripts.squadChecking.map(squadShape)).toEqual(
        ja.scripts.squadChecking.map(squadShape),
      );
      expect(allLines(en).length).toBe(allLines(ja).length);
      for (const [k, step] of ja.steps.entries()) {
        const twin = en.steps[k];
        for (const key of ['hint', 'steer', 'ask', 'got', 'status'] as const) {
          expect(twin?.[key].length).toBe(step[key].length);
        }
      }
    }
    // Shared banks: the same pools with the same number of lines.
    const bankSizes = (c: DemoContent) => {
      const sizes: Record<string, number> = {};
      for (const key of Object.keys(c.banks) as (keyof Banks)[]) {
        const value = c.banks[key];
        if (Array.isArray(value)) sizes[key] = value.length;
        else
          for (const [sub, lines] of Object.entries(value)) sizes[`${key}.${sub}`] = lines.length;
      }
      return sizes;
    };
    expect(bankSizes(EN)).toEqual(bankSizes(JA));
  });

  it('keeps every line short, emoji-free, in its own language and unique', () => {
    for (const content of [JA, EN]) {
      const lines = packs(content).flatMap(allLines);
      for (const line of lines) {
        expect(line.length).toBeGreaterThan(0);
        expect(line.length).toBeLessThanOrEqual(Math.min(CHAT_MAX_LEN, 90));
        expect(line).not.toMatch(/\p{Extended_Pictographic}/u);
        if (content === EN) expect(line).not.toMatch(/[\u3040-\u30ff\u4e00-\u9fff]/);
        // Japanese lines: kana/kanji, or full-width forms only (「3×3－4＝5」).
        else expect(line).toMatch(/[\u3040-\u30ff\u4e00-\u9fff\uff01-\uff5e]/);
      }
      // No two script variants of a question share a line (each group's talk is its own).
      for (const pack of content.questions) {
        const scripted = [
          ...pack.scripts.teaching.flat(),
          ...pack.scripts.checking.flat(),
          ...[...pack.scripts.stuckTeaching, ...pack.scripts.stuckChecking].flatMap((s) => [
            ...s.before,
            ...s.afterTeacher,
            ...s.afterSelf,
          ]),
        ]
          .map((l) => l.text)
          .concat(
            [...pack.scripts.squadTeaching, ...pack.scripts.squadChecking].flatMap(squadLines),
          );
        const repeated = scripted.filter((t, i) => scripted.indexOf(t) !== i);
        expect(repeated).toEqual([]);
      }
    }
  });

  it('ends every stuck "before" with the decision to ask, and starts each way back clearly', () => {
    for (const content of [JA, EN]) {
      for (const pack of packs(content)) {
        for (const s of [...pack.scripts.stuckTeaching, ...pack.scripts.stuckChecking]) {
          expect(s.before.at(-1)?.text).toMatch(/先生|teacher/);
          expect(s.afterTeacher[0]?.text).toMatch(/先生、?ありがとう|Thank/);
          expect(s.afterSelf[0]?.text).toMatch(/先生|teacher/);
          // The lines that steer the flow are spoken by slot 0, which every group has.
          expect(s.afterSelf[0]?.slot).toBe(0);
        }
        for (const s of [...pack.scripts.squadTeaching, ...pack.scripts.squadChecking]) {
          // Asked by slot 0 (every group has one); the helper is named, the thanks fits a
          // helper and the teacher alike, and the way back says nobody came.
          expect(s.before.at(-1)?.text).toMatch(/おたすけ隊|Helper Squad/);
          expect(s.before.at(-1)?.slot).toBe(0);
          expect(s.coach[0]).toMatch(/^(おたすけ隊|Helper Squad)/);
          expect(s.afterHelper[0]?.text).toMatch(/^(ありがとう|Thanks)/);
          expect(s.afterHelper[0]?.text).not.toMatch(/おたすけ隊|先生|teacher|Helper Squad/);
          expect(s.afterSelf[0]?.text).toMatch(/おたすけ隊|Helper Squad|No helper/);
          expect(s.afterSelf[0]?.slot).toBe(0);
        }
      }
    }
  });
});

describe('dialogue variants', () => {
  const topic = topicFor(demoPlan('ja')[0] ?? '', 'ja');
  const variant = (groupNo: number, groupType: 'teach_pair' | 'share', seed = 'k3j9', round = 1) =>
    dialogueFor({ topic, groupType, groupNo, seed, round, calls: demoGroupCalls(groupNo) });

  it('never gives neighbouring groups the same talk', () => {
    for (const seed of ['k3j9', 'zz01', 'a']) {
      for (const type of ['teach_pair', 'share'] as const) {
        for (let g = 1; g < 12; g++) {
          expect(text(variant(g, type, seed))).not.toBe(text(variant(g + 1, type, seed)));
        }
      }
    }
  });

  it('gives calling groups a stuck talk (alternating) and the others a plain one', () => {
    for (let g = 1; g <= 12; g++) {
      expect(variant(g, 'teach_pair').kind).toBe(demoGroupCalls(g) ? 'stuck' : 'plain');
    }
    expect(text(variant(1, 'teach_pair'))).not.toBe(text(variant(4, 'teach_pair')));
    expect(text(variant(4, 'share'))).not.toBe(text(variant(7, 'share')));
  });

  it('uses every variant across a class, and reshuffles for a new demo or round', () => {
    const plain = new Set<string>();
    for (let g = 1; g <= 12; g++) plain.add(text(variant(g, 'teach_pair')));
    // 8 plain groups out of 12 cover all 4 teaching variants (+ both stuck ones).
    expect(plain.size).toBe(6);
    const shuffled = [1, 2, 3].map((round) => text(variant(2, 'teach_pair', 'k3j9', round)));
    expect(new Set(shuffled).size).toBeGreaterThan(1);
  });

  it('gives asking groups an おたすけ隊 talk, the same one their helper coaches from', () => {
    const asked = (g: number, type: 'teach_pair' | 'share') =>
      dialogueFor({
        topic,
        groupType: type,
        groupNo: g,
        seed: 'k3j9',
        round: 1,
        calls: demoGroupCalls(g),
        asks: demoGroupAsksSquad(g),
      });
    expect(Array.from({ length: 12 }, (_, i) => i + 1).filter(demoGroupAsksSquad)).toEqual([
      3, 7, 11,
    ]);
    for (const g of [3, 7, 11]) {
      const d = asked(g, 'teach_pair');
      expect(d.kind).toBe('squad');
      if (d.kind !== 'squad') continue;
      expect(d.script).toBe(
        squadScriptFor({ topic, groupType: 'teach_pair', groupNo: g, seed: 'k3j9', round: 1 }),
      );
    }
    // Consecutive asking groups alternate between the two teaching variants.
    expect(asked(3, 'teach_pair')).not.toEqual(asked(7, 'teach_pair'));
    expect(asked(5, 'teach_pair').kind).toBe('plain');
  });

  it('is the same for every bot (deterministic)', () => {
    expect(variant(5, 'share')).toEqual(variant(5, 'share'));
  });

  it('follows the question’s language, whatever the UI language is', () => {
    const [enFirst] = demoPlan('en');
    expect(topicFor(enFirst ?? '', 'ja').lang).toBe('en');
    const [jaFirst] = demoPlan('ja');
    expect(topicFor(jaFirst ?? '', 'en').lang).toBe('ja');
    expect(topicFor('Free question', 'en').pack).toBe(EN.fallback);
    expect(topicFor('自由な問題', 'ja').pack).toBe(JA.fallback);
    // Keywords of both languages: a student may type either.
    expect(topicFor(jaFirst ?? '', 'ja').keywords).toEqual(
      expect.arrayContaining(['代入', 'plug']),
    );
  });
});

describe('timeline', () => {
  it('times every line in order, the same for every bot, and skips missing speakers', () => {
    const lines = JA.questions[0].scripts.teaching[0] ?? [];
    const all = timeline(lines, 'g1', () => true);
    expect(all.length).toBe(lines.length);
    const times = all.map((l) => l.at);
    expect(times).toEqual([...times].sort((a, b) => a - b));
    expect(new Set(times).size).toBe(times.length);
    expect(timeline(lines, 'g1', () => true)).toEqual(all); // deterministic
    const pair = timeline(lines, 'g1', (l) => l.slot === 0); // no second learner
    expect(pair.every((l) => l.slot === 0)).toBe(true);
    expect(pair.length).toBeLessThan(all.length);
    // A resumed talk starts sooner (custom lead).
    expect(timeline(lines, 'g1', () => true, 0)[0]?.at).toBeLessThan(all[0]?.at ?? 0);
  });
});
