import type { Lang } from '@/lib/i18n';
import type { Role } from '@/types/protocol';

/**
 * Demo content: three fixed questions and, for each, a natural chat between the
 * simulated students of a group. Every line belongs to a role slot ("teach#0",
 * "learn#1", "share#0", …); each bot only speaks its own slots, and the timeline is
 * computed deterministically, so independent bots still talk in the right order.
 */

const DEMO_PLAN_JA = [
  '数学I 教科書p.42 問題5を解こう',
  '地震に備えて避難グッズをそろえる大切さを考えよう',
  '現代文 p.118 筆者の心理描写の一文を探そう',
] as const;

const DEMO_PLAN_EN = [
  'Math: textbook p.42, solve problem 5',
  'Why an earthquake emergency kit matters',
  'Reading p.118: a line showing feelings',
] as const;

/** The three fixed demo questions, in the demo's language. */
export function demoPlan(lang: Lang): readonly string[] {
  return lang === 'en' ? DEMO_PLAN_EN : DEMO_PLAN_JA;
}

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

const SCRIPTS_JA: readonly Script[] = [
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

const SCRIPTS_EN: readonly Script[] = [
  // Math p.42 problem 5
  {
    teaching: [
      L('I’m totally lost from part (2) of problem 5…'),
      T('You use your answer from part (1) first!'),
      L('Wait, we use (1)?'),
      T('Yep. Plug in x = 2 and it gets much simpler'),
      L('Plugged it in! I got 3a − 4 = 5', 1),
      T('Nice, now just solve for a'),
      L('a = 3?'),
      T('Correct! Check it in the original equation'),
      L('Oh it really works'),
      L('Thanks, I get it now!'),
    ],
    checking: [
      S('What did you get for problem 5 (2)?'),
      S('I got a = 3', 1),
      S('Same! Did you plug in the answer from (1)?'),
      S('Yeah, it made the math way easier', 1),
      S('I checked it too and it works'),
      S('Then (3) probably works the same way', 1),
    ],
  },
  // Earthquake emergency kit
  {
    teaching: [
      L('What should go in an emergency kit first?'),
      T('Water and food! About 3 liters of water per person per day'),
      L('Three days of that is pretty heavy…'),
      T('That’s why families split it up to carry'),
      T('A flashlight and a power bank matter too'),
      L('Medicine and glasses too?', 1),
      T('Yes, people forget those but you need them'),
      L('Deciding where the family meets up matters too'),
      L('I’ll check our backpack at home tonight!'),
    ],
    checking: [
      S('Now I’m not sure we even have a kit at home'),
      S('Ours is by the front door', 1),
      S('So keeping it easy to grab is important'),
      S('Don’t forget to check expiry dates', 1),
      S('Apparently you should eat and replace the food sometimes'),
      S('Good idea, I’ll try that at home', 1),
    ],
  },
  // Reading p.118 feelings
  {
    teaching: [
      L('Where do I even look for feelings in the text?'),
      T('Look for lines that don’t say “sad” directly'),
      T('Like “stared blankly out the window” on p.118'),
      L('So actions show the feelings?'),
      T('Exactly! Imagine how they felt in that moment'),
      L('Lonely, or kind of unsure…?', 1),
      T('Good. Link it to the paragraph before as evidence'),
      L('“Their steps grew heavy” might be one too'),
      L('Okay, I’m really getting it now!'),
    ],
    checking: [
      S('How many lines did you find?'),
      S('Three, like “their steps grew heavy”', 1),
      S('Nice! I mixed them up with scenery'),
      S('Some scenery lines carry feelings too', 1),
      S('So “the sky suddenly went dark” counts?'),
      S('I think so! Let’s write down why', 1),
    ],
  },
];

/** Generic lines for any question outside the demo plan. */
const FALLBACK_EN: Script = {
  teaching: [
    L('How should I think about this part?'),
    T('Start by listing what the question gives you'),
    L('Okay, I wrote them down!'),
    T('Nice. Go step by step from there and you’ll get it'),
    L('Got it, thanks!'),
  ],
  checking: [
    S('What answer did you get?'),
    S('Same as you!', 1),
    S('Let’s check we did it the same way'),
    S('Yep, it matches', 1),
  ],
};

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

export function scriptFor(title: string, teaching: boolean, lang: Lang): Line[] {
  const ja = DEMO_PLAN_JA.findIndex((q) => q === title);
  const en = DEMO_PLAN_EN.findIndex((q) => q === title);
  const script =
    ja >= 0 ? SCRIPTS_JA[ja] : en >= 0 ? SCRIPTS_EN[en] : lang === 'en' ? FALLBACK_EN : FALLBACK;
  const picked = script ?? FALLBACK;
  return teaching ? picked.teaching : picked.checking;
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
const REPLIES_JA = [
  'なるほど！',
  'いいね、それで合ってると思う',
  'どこで止まってる？ 一緒に見よう',
  'たしかに！ そう考えればいいのか',
  'ありがとう、参考になる！',
] as const;

const REPLIES_EN = [
  'Oh, I see!',
  'Nice, I think that’s right',
  'Where are you stuck? Let’s look together',
  'True! So that’s how to think about it',
  'Thanks, that helps!',
] as const;

const TEACHER_REPLIES_JA = ['はい！', 'わかりました！', 'ありがとうございます！'] as const;
const TEACHER_REPLIES_EN = ['Okay!', 'Got it!', 'Thank you!'] as const;

export function replies(lang: Lang, teacher: boolean): readonly string[] {
  if (teacher) return lang === 'en' ? TEACHER_REPLIES_EN : TEACHER_REPLIES_JA;
  return lang === 'en' ? REPLIES_EN : REPLIES_JA;
}
