import type { Role } from '@/types/protocol';
import type { Persona, Step } from './content/types';
import type { Topic } from './demoScript';
import { compact, hash, normalize } from './text';

/**
 * The demo's reply engine: how a simulated student answers a real person (a phone in the
 * demo room, or the teacher writing in a group chat). Deterministic and rule-based — no
 * language model:
 *
 * - **Intent** comes from light JA/EN pattern matching plus the question's keywords. Every
 *   quick-phrase chip of `ChatComposer` maps to a high-confidence intent.
 * - **State** only moves forward (`opening → exploring → hinted → resolved`; the reasoning
 *   step only goes up), so the talk progresses instead of looping.
 * - **No faked understanding**: a message the bot did not clearly understand gets a neutral
 *   acknowledgement plus a question that steers back to the current step.
 * - **No repeats**: a reply is built from parts, and no part the bot (or any bot in the
 *   group) already said is used again. When everything fitting is used up, the bot stays
 *   quiet rather than repeat itself.
 */

export type Intent =
  | 'askWhere'
  | 'explainAgain'
  | 'wrong'
  | 'stuck'
  | 'thanks'
  | 'understood'
  | 'correct'
  | 'topic'
  | 'affirm'
  | 'greeting'
  | 'offTopic'
  | 'unknown';

export type TeacherIntent =
  'wait' | 'finish' | 'progress' | 'hint' | 'praise' | 'encourage' | 'other';

/** Japanese cues, matched on `compact` text (substring). */
const JA = {
  askWhere: [
    'どこがわから',
    'どこが分から',
    'どこがむずかし',
    'どこが難し',
    'どこで止ま',
    'どこでつまず',
    'なにがわから',
    '何がわから',
  ],
  explainAgain: [
    'もう一回',
    'もう一度',
    'もういっかい',
    'もういちど',
    '説明して',
    'もう少しくわしく',
  ],
  stuck: [
    'わからない',
    'わかんない',
    '分からない',
    'わかってない',
    'わからん',
    'むずかしい',
    '難しい',
    '教えて',
    'おしえて',
    '困った',
    'こまった',
    'つまず',
    '止まって',
    'とまって',
    'できない',
    'ヒント',
    '??',
  ],
  thanks: ['ありがと', 'サンキュ', '感謝', '助かった', 'たすかった'],
  understood: [
    'わかった',
    '分かった',
    'わかりました',
    'なるほど',
    '理解',
    'できた',
    '解けた',
    'とけた',
    'そういうこと',
    '納得',
  ],
  affirm: [
    'はい',
    'うん',
    'そう',
    '合ってる',
    'あってる',
    '正解',
    'いいね',
    'おけ',
    'オッケー',
    'りょうかい',
    '了解',
  ],
  greeting: ['こんにちは', 'よろしく', 'はじめまして', 'おはよう', 'やっほ', 'ハロー'],
  offTopic: [
    'ゲーム',
    '昼ごはん',
    'ひるごはん',
    '給食',
    '部活',
    '放課後',
    '休み時間',
    'テレビ',
    'ユーチューブ',
    'アニメ',
    'マンガ',
    '漫画',
    'ねむい',
    '眠い',
    'おなかすいた',
    'お腹すいた',
    '帰りたい',
    '遊ぼ',
    'あそぼ',
    '週末',
  ],
} as const;

/** English cues, matched on `normalize`d text (word boundaries). */
const EN = {
  askWhere:
    /\b(which|what) part\b|\bwhere (are you|r u|did you get|do you get) stuck\b|\bwhat'?s (hard|confusing|tricky)\b|\bwhat is (hard|confusing|tricky)\b/,
  explainAgain: /\bagain\b|\bone more time\b|\bexplain\b|\brepeat\b/,
  stuck:
    /\b(don'?t|do not|didn'?t|can'?t|cannot) (get|understand|know|do|solve)\b|\bconfus|\blost\b|\bstuck\b|\bhard\b|\bhelp\b|\bno idea\b|\bnot sure\b|\bhint\b|\?\?/,
  thanks: /\bthank|\bthx\b|\bty\b|\bappreciate/,
  understood:
    /\bgot it\b|\bi see\b|\bmakes sense\b|\bget it\b|\bunderstand\b|\bsolved\b|\bfigured\b|\bi did it\b|\bclicked\b/,
  affirm: /^(yes|yeah|yep|yup|right|correct|exactly|ok|okay|sure|true|that'?s right)\b/,
  greeting: /^(hi|hello|hey|yo|howdy)\b|\bnice to meet\b|\bgood (morning|afternoon)\b/,
  offTopic:
    /\b(games?|lunch|minecraft|fortnite|youtube|anime|manga|weekend|tv|movies?|bored|sleepy|hungry|recess)\b/,
} as const;

const TEACHER_JA = {
  wait: ['待って', 'まって', '今行く', 'いま行く', 'すぐ行く', '行きます', 'いきます', '少々'],
  finish: ['完了', '押して', 'おして', '終わったら', '次の問題', '終わりに', 'しめくく'],
  progress: [
    'どう?',
    'どう？',
    '進んで',
    '大丈夫',
    'できた?',
    'できた？',
    'できそう',
    'わかる?',
    'わかる？',
    'どこまで',
    '順調',
  ],
  hint: ['てみて', 'てごらん', '使って', '考えて', '思い出して', '見直して', '注目', 'ヒント'],
  praise: ['いいね', 'すごい', 'えらい', 'すばらしい', '素晴らしい', '上手', 'さすが', 'ナイス'],
  encourage: ['がんば', '頑張', 'ファイト', 'その調子', 'あと少し', 'もう少し'],
} as const;

const TEACHER_EN = {
  wait: /\bwait\b|\bcoming\b|\bon my way\b|\bone (moment|sec|second|minute)\b|\bhold on\b|\bbe right there\b/,
  finish:
    /\bfinish|\bwrap (it )?up\b|\btap done\b|\bpress done\b|\bmark (it )?done\b|\bnext question\b/,
  progress: /\bhow('?s| is| are)\b|\bprogress\b|\bdone\?|\bok\?|\bokay\?|\bwhere are you\b/,
  hint: /\btry\b|\buse\b|\bremember\b|\blook at\b|\bcheck\b|\bthink about\b|\bhint\b/,
  praise: /\bgreat\b|\bnice\b|\bgood job\b|\bwell done\b|\bawesome\b|\bexcellent\b|\bbrilliant\b/,
  encourage:
    /\byou can\b|\bkeep going\b|\bkeep it up\b|\bgo for it\b|\balmost there\b|\bgood luck\b/,
} as const;

const anyOf = (text: string, cues: readonly string[]) => cues.some((cue) => text.includes(cue));

/** Words that show the message is about this question. */
function onTopic(c: string, topic: Pick<Topic, 'keywords'>): boolean {
  return topic.keywords.some((k) => k.length > 0 && c.includes(k));
}

function answerIn(n: string, topic: Pick<Topic, 'answer'>): 'correct' | 'wrong' | null {
  const check = topic.answer;
  if (!check) return null;
  // Spaces kept between words ("i got a=3"), dropped around = and / ("a = 1/3" → "a=1/3").
  const c = n.replace(/\s*([=/])\s*/g, '$1');
  const attempt = check.attempt.exec(c)?.[1];
  if (attempt !== undefined && attempt !== check.value) return 'wrong';
  return check.correct.test(c) ? 'correct' : null;
}

/** What a student's message is about. Order matters: see the comments. */
export function detectIntent(text: string, topic: Pick<Topic, 'keywords' | 'answer'>): Intent {
  const n = normalize(text);
  const c = compact(text);
  if (c.length === 0) return 'unknown';
  // Quick phrases first: 「どこがわからない？」 contains わからない but asks the other way round.
  if (anyOf(c, JA.askWhere) || EN.askWhere.test(n)) return 'askWhere';
  if (anyOf(c, JA.explainAgain) || EN.explainAgain.test(n)) return 'explainAgain';
  // A wrong answer is always worth correcting, even when wrapped in thanks.
  const answer = answerIn(n, topic);
  if (answer === 'wrong') return 'wrong';
  // 「ありがとう、でもまだわからない」 is still stuck.
  if (anyOf(c, JA.stuck) || EN.stuck.test(n)) return 'stuck';
  if (anyOf(c, JA.thanks) || EN.thanks.test(n)) return 'thanks';
  if (anyOf(c, JA.understood) || EN.understood.test(n)) return 'understood';
  if (answer === 'correct') return 'correct';
  if (onTopic(c, topic)) return 'topic';
  if (anyOf(c, JA.greeting) || EN.greeting.test(n)) return 'greeting';
  if (anyOf(c, JA.offTopic) || EN.offTopic.test(n)) return 'offTopic';
  if (c.length <= 12 && (anyOf(c, JA.affirm) || EN.affirm.test(n))) return 'affirm';
  return 'unknown';
}

/** What the teacher's message (in a group chat) asks of the group. */
export function detectTeacherIntent(text: string, topic: Pick<Topic, 'keywords'>): TeacherIntent {
  const n = normalize(text);
  const c = compact(text);
  if (anyOf(c, TEACHER_JA.wait) || TEACHER_EN.wait.test(n)) return 'wait';
  if (anyOf(c, TEACHER_JA.finish) || TEACHER_EN.finish.test(n)) return 'finish';
  if (anyOf(c, TEACHER_JA.progress) || TEACHER_EN.progress.test(n)) return 'progress';
  if (onTopic(c, topic) || anyOf(c, TEACHER_JA.hint) || TEACHER_EN.hint.test(n)) return 'hint';
  if (anyOf(c, TEACHER_JA.praise) || TEACHER_EN.praise.test(n)) return 'praise';
  if (anyOf(c, TEACHER_JA.encourage) || TEACHER_EN.encourage.test(n)) return 'encourage';
  return 'other';
}

/** When several messages arrive before the bot answers, it answers the weightiest one. */
export const INTENT_WEIGHT: Record<Intent, number> = {
  thanks: 9,
  understood: 8,
  wrong: 7,
  correct: 7,
  askWhere: 6,
  explainAgain: 6,
  stuck: 5,
  topic: 4,
  greeting: 3,
  affirm: 2,
  offTopic: 2,
  unknown: 1,
};

export type Stage = 'opening' | 'exploring' | 'hinted' | 'resolved';
const STAGE_ORDER: readonly Stage[] = ['opening', 'exploring', 'hinted', 'resolved'];

/** The conversation as one bot remembers it. */
export interface Talk {
  stage: Stage;
  /** Current reasoning step (0–2); only goes up. */
  step: number;
  /** Every reply part this bot already used. */
  used: readonly string[];
  /** The bot's last message asked something ("…合ってる？"), so a plain "yes" answers it. */
  asked: boolean;
}

export const newTalk = (): Talk => ({ stage: 'opening', step: 0, used: [], asked: false });

/** Who is answering, about what. */
export interface Speaker {
  topic: Topic;
  /** The answering bot's role in the group. */
  role: Role;
  persona: Persona;
  /** Varies phrasing between groups and bots. */
  seed: string;
}

export interface Reply {
  text: string;
  talk: Talk;
  /** The talk is over for this bot: it checks off (教え合い完了). */
  complete: boolean;
}

type Pool = readonly string[];

/** First option whose every part has an unused line (rotated by seed); null if none. */
function compose(
  options: readonly (readonly Pool[])[],
  used: ReadonlySet<string>,
  seed: string,
  join: (parts: readonly string[]) => string,
): string[] | null {
  for (const parts of options) {
    const chosen: string[] = [];
    for (const [i, pool] of parts.entries()) {
      if (pool.length === 0) break;
      const start = Math.floor(hash(`${seed}:${i}:${pool[0] ?? ''}`) * pool.length);
      const found = pool
        .map((_, k) => pool[(start + k) % pool.length] ?? '')
        .find((line) => line && !used.has(line) && !chosen.includes(line));
      if (found === undefined) break;
      chosen.push(found);
    }
    if (chosen.length === parts.length && !used.has(join(chosen))) return chosen;
  }
  return null;
}

/** English parts take a space; Japanese ones only after 「！」「？」 (as the scripts write it). */
const joinFor =
  (lang: Topic['lang']) =>
  (parts: readonly string[]): string =>
    parts.reduce(
      (out, part) =>
        out === '' ? part : out + (lang === 'en' || /[！？!?]$/.test(out) ? ' ' : '') + part,
      '',
    );

const later = (a: Stage, b: Stage): Stage =>
  STAGE_ORDER.indexOf(a) >= STAGE_ORDER.indexOf(b) ? a : b;

function stepOf(speaker: Speaker, step: number): Step {
  const steps = speaker.topic.pack.steps;
  return steps[Math.max(0, Math.min(steps.length - 1, step))] ?? steps[0];
}

function finish(
  speaker: Speaker,
  talk: Talk,
  history: readonly string[],
  options: readonly (readonly Pool[])[],
  next: Partial<Talk>,
  complete = false,
): Reply | null {
  const join = joinFor(speaker.topic.lang);
  const used = new Set([...talk.used, ...history]);
  const parts = compose(options, used, `${speaker.seed}:${talk.used.length}`, join);
  if (!parts) return null;
  const text = join(parts);
  return {
    text,
    talk: {
      stage: next.stage ?? talk.stage,
      step: Math.max(talk.step, next.step ?? talk.step),
      used: [...talk.used, ...parts, text],
      asked: /[?？]$/.test(text),
    },
    complete,
  };
}

/** The single message a bot sends when a real student joins its group; then it waits. */
export function openingFor(speaker: Speaker, history: readonly string[] = []): Reply | null {
  const { pack } = speaker.topic;
  return finish(speaker, newTalk(), history, [[pack.openings[speaker.role]]], { stage: 'opening' });
}

/** A bot that explains (teach) or compares (share). */
function helperReply(
  speaker: Speaker,
  talk: Talk,
  intent: Intent,
  history: readonly string[],
): Reply | null {
  const { pack, content } = speaker.topic;
  const b = content.banks;
  const here = stepOf(speaker, talk.step);
  const nextStep = Math.min(talk.step + 1, pack.steps.length - 1);
  const ahead = stepOf(speaker, nextStep);
  const ack = b.ack[speaker.persona];
  const go = (options: readonly (readonly Pool[])[], next: Partial<Talk>, complete = false) =>
    finish(speaker, talk, history, options, next, complete);

  if (talk.stage === 'resolved') {
    // Already done: help again if asked, otherwise keep it short (or say nothing new).
    if (intent === 'stuck' || intent === 'explainAgain' || intent === 'wrong') {
      return go([[here.hint], [ahead.hint]], {});
    }
    if (intent === 'offTopic') return go([[b.offTopic]], {});
    return go([[b.afterDone]], {});
  }
  const exploring = later(talk.stage, 'exploring');
  switch (intent) {
    case 'thanks':
      return go([[b.welcome], [b.close]], { stage: 'resolved' }, true);
    case 'understood':
      return go([[b.close], [b.welcome]], { stage: 'resolved' }, true);
    case 'askWhere':
      return go(
        speaker.role === 'share'
          ? [[pack.sharePoint], [here.steer]]
          : [[b.selfOk, here.steer], [here.steer], [b.keepGoing]],
        { stage: exploring },
      );
    case 'explainAgain':
      // Say it another way; once this step's hints are used up, the next step's.
      return go([[here.hint], [ahead.hint], [b.keepGoing, here.steer]], {
        stage: 'hinted',
        step: here.hint.every((h) => talk.used.includes(h)) ? nextStep : talk.step,
      });
    case 'stuck': {
      // The first time, a hint for this step; after that, the next step's (progressive).
      const step = talk.stage === 'hinted' ? nextStep : talk.step;
      const s = stepOf(speaker, step);
      return go([[s.hint], [here.hint], [b.keepGoing, s.steer]], { stage: 'hinted', step });
    }
    case 'wrong':
      return go([[pack.wrong], [stepOf(speaker, 1).hint]], { stage: 'hinted', step: 1 });
    case 'correct': {
      const last = stepOf(speaker, pack.steps.length - 1);
      return go([[pack.correct, last.steer], [pack.correct], [b.onTrack, last.steer]], {
        stage: 'hinted',
        step: pack.steps.length - 1,
      });
    }
    case 'topic':
      return go([[b.onTrack, ahead.steer], [b.onTrack, ahead.hint], [b.keepGoing]], {
        stage: exploring,
        step: nextStep,
      });
    case 'affirm':
      return go([[b.keepGoing, here.steer], [here.steer]], { stage: exploring });
    case 'greeting':
      return go([[b.greet, here.steer], [here.steer]], { stage: exploring });
    case 'offTopic':
      return go([[b.offTopic, here.steer], [b.offTopic]], {});
    case 'unknown':
      return go([[ack, here.steer], [ack, b.keepGoing], [b.keepGoing]], { stage: exploring });
  }
}

/** A bot that is being taught (learn): it only moves on after a real explanation. */
function learnerReply(
  speaker: Speaker,
  talk: Talk,
  intent: Intent,
  history: readonly string[],
): Reply | null {
  const { pack, content } = speaker.topic;
  const b = content.banks;
  const last = pack.steps.length - 1;
  const here = stepOf(speaker, talk.step);
  const go = (options: readonly (readonly Pool[])[], next: Partial<Talk>, complete = false) =>
    finish(speaker, talk, history, options, next, complete);

  if (talk.stage === 'resolved') return go([[b.afterDone]], {});
  const exploring = later(talk.stage, 'exploring');
  // Learning something: on-topic words, the right answer, or "yes" to the bot's own question.
  const learns = intent === 'topic' || intent === 'correct' || (intent === 'affirm' && talk.asked);
  if (learns) {
    if (talk.step >= last) {
      return go([[here.got, b.closeLearner], [b.closeLearner]], { stage: 'resolved' }, true);
    }
    return go([[here.got], [b.onTrack, stepOf(speaker, talk.step + 1).ask]], {
      stage: 'hinted',
      step: talk.step + 1,
    });
  }
  switch (intent) {
    case 'thanks':
      // Thanked after real progress: done. Before any: do not pretend to understand.
      return talk.step > 0
        ? go([[b.closeLearner]], { stage: 'resolved' }, true)
        : go([[b.ack[speaker.persona], here.ask], [here.ask]], { stage: exploring });
    case 'askWhere':
      return go([[pack.stuckPoint], [here.ask]], { stage: exploring });
    case 'explainAgain':
      return go([[here.ask], [b.clarify, here.ask]], { stage: exploring });
    case 'stuck':
      return go([[b.together, here.ask], [here.ask]], { stage: exploring });
    case 'understood':
      return go([[b.notYet, here.ask], [here.ask]], { stage: exploring });
    case 'greeting':
      return go([[b.greet, pack.stuckPoint], [pack.stuckPoint], [here.ask]], { stage: exploring });
    case 'offTopic':
      return go([[b.offTopic, here.ask], [b.offTopic]], {});
    case 'wrong':
    case 'affirm':
    case 'unknown':
    default:
      return go([[b.clarify, here.ask], [b.clarify], [here.ask]], { stage: exploring });
  }
}

/** The bot's answer to a student's message, or null when it has nothing new to say. */
export function replyToStudent(
  speaker: Speaker,
  talk: Talk,
  intent: Intent,
  history: readonly string[] = [],
): Reply | null {
  return speaker.role === 'learn'
    ? learnerReply(speaker, talk, intent, history)
    : helperReply(speaker, talk, intent, history);
}

/**
 * The bot's (polite) answer to the teacher. `finish` completes the talk. `waiting` = the
 * group is stuck and has called the teacher, so "how is it going?" gets an honest answer.
 */
export function replyToTeacher(
  speaker: Speaker,
  talk: Talk,
  intent: TeacherIntent,
  history: readonly string[] = [],
  waiting = false,
): Reply | null {
  const t = speaker.topic.content.banks.teacher;
  const here = stepOf(speaker, talk.step);
  const go = (options: readonly (readonly Pool[])[], next: Partial<Talk>, complete = false) =>
    finish(speaker, talk, history, options, next, complete);
  if (waiting && intent === 'progress') return go([[t.stuck], [t.wait]], {});
  switch (intent) {
    case 'wait':
      return go([[t.wait], [t.other]], {});
    case 'finish':
      return go([[t.finish], [t.other]], { stage: 'resolved' }, true);
    case 'progress':
      return talk.stage === 'resolved'
        ? go([[t.done], [t.other]], {})
        : go([[here.status], [t.other]], {});
    case 'hint':
      return go([[t.hint], [t.other]], {
        stage: later(talk.stage, 'hinted'),
        step: Math.min(talk.step + 1, speaker.topic.pack.steps.length - 1),
      });
    case 'praise':
      return go([[t.praise], [t.other]], {});
    case 'encourage':
      return go([[t.encourage], [t.other]], {});
    case 'other':
      return go([[t.other]], {});
  }
}

/** One-off lines for things that happen in the group (no message to answer). */
export function eventLine(
  speaker: Speaker,
  talk: Talk,
  event: 'humanChecked' | 'humanCalled',
  history: readonly string[] = [],
): Reply | null {
  const b = speaker.topic.content.banks;
  return event === 'humanChecked'
    ? finish(speaker, talk, history, [[b.humanChecked]], { stage: 'resolved' }, true)
    : finish(speaker, talk, history, [[b.humanCalled]], {});
}

/**
 * おたすけ隊 one-liners. `welcome`: a group greets a real student who came to help (what it
 * is stuck on is right above in the chat); `bye`: a helper bot leaves (completes the visit).
 */
export function squadLine(
  speaker: Speaker,
  talk: Talk,
  kind: 'callToo' | 'welcome' | 'thanksBye' | 'hello' | 'bye',
  history: readonly string[] = [],
): Reply | null {
  const s = speaker.topic.content.banks.squad;
  switch (kind) {
    case 'welcome':
      return finish(speaker, talk, history, [[s.welcome]], {
        stage: later(talk.stage, 'exploring'),
      });
    case 'hello':
      return finish(speaker, talk, history, [[s.hello]], { stage: later(talk.stage, 'exploring') });
    case 'bye':
      return finish(speaker, talk, history, [[s.bye]], { stage: 'resolved' }, true);
    case 'thanksBye':
      return finish(speaker, talk, history, [[s.thanksBye]], { stage: 'resolved' }, true);
    case 'callToo':
      return finish(speaker, talk, history, [[s.callToo]], {});
  }
}

const OPENS_ALREADY_JA =
  /^(?:[「“"(（]|え|あ|うーん|なるほど|いいね|そう|ほんと|じゃあ|でも|わからない|先生)/;
const OPENS_ALREADY_EN =
  /^(?:Oh|Hmm|Wait|Yes|Yep|Yeah|Nice|So|Okay|Huh|Then|But|Exactly|Correct|Right|True|Same|Good|Hi|Thanks|Thank|No)\b/;

/**
 * Persona colour on scripted lines: now and then a bot starts with its own interjection
 * (「うーん、」「Hmm, 」…), so 30 bots do not sound like clones. `roll` ∈ [0, 1).
 */
export function voice(text: string, fillers: readonly string[], roll: number): string {
  if (roll >= 0.3 || fillers.length === 0) return text;
  // Lines that already open with an interjection or a quote stay as they are.
  if (OPENS_ALREADY_JA.test(text) || OPENS_ALREADY_EN.test(text)) return text;
  const filler = fillers[Math.floor((roll / 0.3) * fillers.length)] ?? fillers[0] ?? '';
  // English: lower-case the first word after the filler, unless it is "I" or a symbol.
  const first = text.charAt(0);
  const lowered =
    filler.endsWith(' ') && /[A-Z]/.test(first) && !/^I\b|^I[’']/.test(text)
      ? first.toLowerCase() + text.slice(1)
      : text;
  return filler + lowered;
}
