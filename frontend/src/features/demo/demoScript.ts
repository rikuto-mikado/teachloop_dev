import type { Role } from '@/types/protocol';

/**
 * Demo content: three fixed questions and, for each, a natural chat between the
 * simulated students of a group. Every line belongs to a role slot ("teach#0",
 * "learn#1", "share#0", …); each bot only speaks its own slots, and the timeline is
 * computed deterministically, so independent bots still talk in the right order.
 */

export const DEMO_PLAN = [
  '数学I 教科書p.42 問題5を解こう',
  '地震に備えて避難グッズをそろえる大切さを考えよう',
  '現代文 p.118 筆者の心理描写の一文を探そう',
] as const;

export interface Line {
  role: Role;
  /** Which member of that role speaks (0 = first by name). */
  slot: number;
  text: string;
}

type Script = { teaching: Line[]; checking: Line[] };

const T = (text: string, slot = 0): Line => ({ role: 'teach', slot, text });
const L = (text: string, slot = 0): Line => ({ role: 'learn', slot, text });
const S = (text: string, slot = 0): Line => ({ role: 'share', slot, text });

const SCRIPTS: readonly Script[] = [
  // 数学I 教科書p.42 問題5
  {
    teaching: [
      L('問題5の(2)から全然わからない…'),
      T('まず(1)の答えを使うんだよ！'),
      L('え、(1)使うの？'),
      T('そう。x＝2を代入すると式が簡単になる'),
      L('代入した！ 3a－4＝5 になった', 1),
      T('いいね、あとはaについて解くだけ'),
      L('a＝3 かな？'),
      T('正解！ 最後に元の式で確かめてみよう'),
      L('ほんとだ、ちゃんと成り立つ'),
      L('ありがとう、わかった！'),
    ],
    checking: [
      S('問題5の(2)、答えどうなった？'),
      S('a＝3 になったよ', 1),
      S('同じ！ (1)の答えを代入した？'),
      S('うん。その方が計算ラクだった', 1),
      S('検算もしたけど合ってた'),
      S('じゃあ(3)もこのやり方でいけそうだね', 1),
    ],
  },
  // 地震に備えて避難グッズをそろえる大切さ
  {
    teaching: [
      L('避難グッズって、何から入れればいいの？'),
      T('まずは水と食料！ 水は1人1日3リットルが目安だって'),
      L('3日分だとけっこう重いね…'),
      T('だから家族で分けて持つといいらしい'),
      T('あとは懐中電灯とモバイルバッテリーも大事'),
      L('常備薬とかメガネも？', 1),
      T('そう、忘れがちだけど必要だよね'),
      L('家族で集合場所を決めておくのも大事だね'),
      L('帰ったらうちのリュック確認してみる！'),
    ],
    checking: [
      S('うちの避難グッズ、あるか不安になってきた'),
      S('うちは玄関に置いてあるよ', 1),
      S('すぐ持ち出せる場所が大事なんだね'),
      S('賞味期限のチェックも忘れずに', 1),
      S('非常食、たまに食べて入れ替えるといいらしい'),
      S('それいいね、今度家でやってみる', 1),
    ],
  },
  // 現代文 p.118 筆者の心理描写
  {
    teaching: [
      L('心理描写って、どこを探せばいいの？'),
      T('「悲しい」みたいに直接書いてない文がポイントだよ'),
      T('p.118の「窓の外をぼんやり眺めていた」とか'),
      L('行動で気持ちを表してるってこと？'),
      T('そう！ そのときの気持ちを想像してみて'),
      L('さびしさとか、迷ってる感じかな…', 1),
      T('いいと思う。前の段落とつなげると根拠になるよ'),
      L('「足取りが重くなった」もそうかも'),
      L('なるほど、だいぶわかってきた！'),
    ],
    checking: [
      S('心理描写、何個見つけた？'),
      S('3つかな。「足取りが重くなった」とか', 1),
      S('それいいね！ 自分は情景描写と迷ってた'),
      S('情景に気持ちを重ねてる文もあるよね', 1),
      S('じゃあ「空が急に暗くなった」も入るかな'),
      S('入ると思う！ 理由も書いておこう', 1),
    ],
  },
];

/** Generic lines for any question outside the demo plan. */
const FALLBACK: Script = {
  teaching: [
    L('ここ、どう考えればいいの？'),
    T('まず問題文の条件を整理してみよう'),
    L('条件を書き出してみた！'),
    T('いいね。そこから順番に考えると解けるよ'),
    L('わかった、ありがとう！'),
  ],
  checking: [
    S('答え、どうなった？'),
    S('同じになったよ！', 1),
    S('やり方も同じか確認しよう'),
    S('うん、合ってた', 1),
  ],
};

export function scriptFor(title: string, teaching: boolean): Line[] {
  const index = DEMO_PLAN.findIndex((q) => q === title);
  const script = SCRIPTS[index] ?? FALLBACK;
  return teaching ? script.teaching : script.checking;
}

/** A small deterministic hash, so every bot computes the same "random" timing. */
function hash(text: string): number {
  let h = 2166136261;
  for (const ch of text) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return (h >>> 0) / 4294967296;
}

export interface TimedLine extends Line {
  /** Milliseconds after the groups were announced. */
  at: number;
}

/**
 * When each line is sent: a short pause to "read", then typing time that grows with
 * the length of the line (≈ 1.4 s + 65 ms / character), with a little jitter.
 * Lines whose speaker is missing in this group are skipped.
 */
export function timeline(lines: Line[], seed: string, has: (line: Line) => boolean): TimedLine[] {
  const out: TimedLine[] = [];
  let at = 2200 + hash(`${seed}:start`) * 1800;
  for (const [i, line] of lines.entries()) {
    if (!has(line)) continue;
    const typing = 1400 + line.text.length * 65;
    at += typing + hash(`${seed}:${i}`) * 1500;
    out.push({ ...line, at: Math.round(at) });
  }
  return out;
}

/** Friendly replies when a real student (or the teacher) writes in a bot's group. */
export const REPLIES = [
  'なるほど！',
  'いいね、それで合ってると思う',
  'どこで止まってる？ 一緒に見よう',
  'たしかに！ そう考えればいいのか',
  'ありがとう、参考になる！',
] as const;

export const TEACHER_REPLIES = ['はい！', 'わかりました！', 'ありがとうございます！'] as const;
