import type { Lang } from '@/lib/i18n';
import type { GroupType } from '@/types/protocol';
import { EN } from './content/en';
import { JA } from './content/ja';
import type { DemoContent, Line, QuestionPack, SquadScript, StuckScript } from './content/types';
import { demoQuestion } from './demoPlan';
import { compact, hash } from './text';

/**
 * Which conversation a group of simulated students has. Every line belongs to a role slot
 * ("teach#0", "learn#1", "share#0", …); each bot only speaks its own slots, and both the
 * variant and the timeline are computed deterministically, so independent bots agree.
 */

export type { Line } from './content/types';

/** One right answer, for questions that have one (the math question). */
export interface AnswerCheck {
  /** Matched against `normalize`d text with no spaces around "=" and "/". */
  correct: RegExp;
  /** Any attempt at an answer; captures the value. */
  attempt: RegExp;
  value: string;
}

const MATH_ANSWER: AnswerCheck = {
  correct: /(?:^|[^a-z])a=3(?![\d/.])|^(?:a=)?3(?:かな|です|だよ|だ|になった|でしょ|[!?！？.。])*$/,
  attempt: /(?:^|[^a-z])a=(-?\d+(?:\/\d+)?)/,
  value: '3',
};

/** The question being talked about: content in the question's language + matching aids. */
export interface Topic {
  lang: Lang;
  content: DemoContent;
  pack: QuestionPack;
  /** Keywords of both languages (people may type either), in `compact` form. */
  keywords: readonly string[];
  answer: AnswerCheck | null;
}

/**
 * Bots talk in the language the question is written in, whatever the UI language is; a
 * question of the teacher's own gets generic lines in the demo's language.
 */
export function topicFor(title: string, lang: Lang): Topic {
  const question = demoQuestion(title);
  const talkLang = question?.lang ?? lang;
  const content = talkLang === 'en' ? EN : JA;
  const twin = talkLang === 'en' ? JA : EN;
  const pack = question ? content.questions[question.index] : content.fallback;
  const twinPack = question ? twin.questions[question.index] : twin.fallback;
  return {
    lang: talkLang,
    content,
    pack,
    keywords: [...new Set([...pack.keywords, ...twinPack.keywords].map(compact))],
    answer: question?.index === 0 ? MATH_ANSWER : null,
  };
}

export type Dialogue =
  | { kind: 'plain'; lines: Line[] }
  | { kind: 'stuck'; script: StuckScript }
  | { kind: 'squad'; script: SquadScript };

function pick<T>(pool: readonly T[], index: number): T {
  const item = pool[((index % pool.length) + pool.length) % pool.length];
  if (item === undefined) throw new Error('empty dialogue pool');
  return item;
}

/**
 * The conversation for one group. Neighbouring groups always get different variants (the
 * index walks the pool by group number); groups that call the teacher (`calls`) get a
 * "stuck" variant — they are three apart, so consecutive callers alternate too. The offset
 * comes from the room's seed and the round, so a new demo (or a new round) reshuffles.
 */
export function dialogueFor(options: {
  topic: Topic;
  groupType: GroupType;
  groupNo: number;
  seed: string;
  round: number;
  calls: boolean;
  /** The group asks おたすけ隊 (it may also ring the teacher later: `calls`). */
  asks?: boolean;
}): Dialogue {
  const { scripts } = options.topic.pack;
  const teaching = options.groupType === 'teach_pair';
  // One step further each round, so a rematch never replays a group's previous variant.
  const offset = Math.floor(hash(options.seed) * 997) + options.round;
  if (options.asks) {
    return { kind: 'squad', script: squadScriptFor(options) };
  }
  if (options.calls) {
    const pool = teaching ? scripts.stuckTeaching : scripts.stuckChecking;
    return { kind: 'stuck', script: pick(pool, Math.floor((options.groupNo - 1) / 3) + offset) };
  }
  const pool = teaching ? scripts.teaching : scripts.checking;
  return { kind: 'plain', lines: pick(pool, options.groupNo - 1 + offset) };
}

/**
 * The おたすけ隊 script of a group that asks for a helper. The helper bot (from another
 * group) computes the same one, so its coaching fits the group's sticking point.
 */
export function squadScriptFor(options: {
  topic: Topic;
  groupType: GroupType;
  groupNo: number;
  seed: string;
  round: number;
}): SquadScript {
  const { scripts } = options.topic.pack;
  const pool = options.groupType === 'teach_pair' ? scripts.squadTeaching : scripts.squadChecking;
  const offset = Math.floor(hash(options.seed) * 997) + options.round;
  // Asking groups are four apart: walk the pool by that step so neighbours alternate.
  return pick(pool, Math.floor((options.groupNo - 3) / 4) + offset);
}

export interface TimedLine extends Line {
  /** Milliseconds after the talk started. */
  at: number;
}

/**
 * When each line is sent: a short pause to "read", then typing time that grows with
 * the length of the line (≈ 1.4 s + 65 ms / character), with a little jitter.
 * Lines whose speaker is missing in this group are skipped.
 */
export function timeline(
  lines: readonly Line[],
  seed: string,
  has: (line: Line) => boolean,
  lead = 2200 + hash(`${seed}:start`) * 1800,
): TimedLine[] {
  const out: TimedLine[] = [];
  let at = lead;
  for (const [i, line] of lines.entries()) {
    if (!has(line)) continue;
    const typing = 1400 + line.text.length * 65;
    at += typing + hash(`${seed}:${i}`) * 1500;
    out.push({ ...line, at: Math.round(at) });
  }
  return out;
}
