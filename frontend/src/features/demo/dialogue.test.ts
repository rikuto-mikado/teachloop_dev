import { describe, expect, it } from 'vitest';
import { chatCopy } from '@/components/chat/chat-copy';
import { setLang, type Lang } from '@/lib/i18n';
import type { Role } from '@/types/protocol';
import { EN } from './content/en';
import { JA } from './content/ja';
import { demoPlan } from './demoPlan';
import { topicFor } from './demoScript';
import {
  detectIntent,
  detectTeacherIntent,
  eventLine,
  newTalk,
  openingFor,
  replyToStudent,
  replyToTeacher,
  voice,
  type Intent,
  type Reply,
  type Speaker,
  type Talk,
} from './dialogue';

const math = (lang: Lang) => topicFor(demoPlan(lang)[0] ?? '', lang);
const kit = (lang: Lang) => topicFor(demoPlan(lang)[1] ?? '', lang);
const speaker = (lang: Lang, role: Role, topic = math(lang)): Speaker => ({
  topic,
  role,
  persona: 'polite',
  seed: 'room:1:2:あおい',
});
const STAGES = ['opening', 'exploring', 'hinted', 'resolved'];

/** Plays student messages (as intents) against a bot; returns every reply. */
function play(who: Speaker, intents: readonly Intent[]): { replies: (Reply | null)[]; talk: Talk } {
  let talk = openingFor(who)?.talk ?? newTalk();
  const replies: (Reply | null)[] = [];
  for (const intent of intents) {
    const reply = replyToStudent(who, talk, intent);
    replies.push(reply);
    if (reply) talk = reply.talk;
  }
  return { replies, talk };
}

describe('intent detection', () => {
  it('maps every quick-phrase chip to a clear intent, in both languages', () => {
    const expected = {
      askBubble: 'askWhere',
      thumbsUp: 'understood',
      replay: 'explainAgain',
      heart: 'thanks',
    };
    for (const lang of ['ja', 'en'] as const) {
      setLang(lang, false);
      for (const phrase of chatCopy.quickPhrases) {
        expect(detectIntent(phrase.text, math(lang))).toBe(
          expected[phrase.glyph as keyof typeof expected],
        );
      }
    }
    setLang('ja', false);
  });

  it.each([
    ['よろしくね', 'greeting'],
    ['Hi there', 'greeting'],
    ['(2)がまだわからない…', 'stuck'],
    ['I’m totally lost', 'stuck'],
    ['ありがとう、でもまだわからない', 'stuck'],
    ['a=5になった', 'wrong'],
    ['a = 1/3?', 'wrong'],
    ['ａ＝３かな？', 'correct'],
    ['I got a = 3', 'correct'],
    ['3かな', 'correct'],
    ['x=2を代入するんだよ', 'topic'],
    ['plug in x = 2', 'topic'],
    ['なるほど！', 'understood'],
    ['oh that makes sense', 'understood'],
    ['うん', 'affirm'],
    ['yeah', 'affirm'],
    ['昨日のゲームやった？', 'offTopic'],
    ['what did you have for lunch', 'offTopic'],
    ['ふーん', 'unknown'],
    ['purple elephant', 'unknown'],
    ['', 'unknown'],
  ] as const)('reads %j as %s', (text, intent) => {
    expect(detectIntent(text, math('ja'))).toBe(intent);
  });

  it('knows each question’s own words (and never guesses answers for open questions)', () => {
    expect(detectIntent('水は3日分いるよ', kit('ja'))).toBe('topic');
    expect(detectIntent('a flashlight and a radio', kit('en'))).toBe('topic');
    expect(detectIntent('a=3', kit('ja'))).not.toBe('correct');
  });

  it.each([
    ['ちょっと待っててね', 'wait'],
    ['I’m coming over', 'wait'],
    ['終わったら完了押してね', 'finish'],
    ['どう？進んでる？', 'progress'],
    ['how is it going?', 'progress'],
    ['(1)の答えを使ってみて', 'hint'],
    ['try plugging in x', 'hint'],
    ['すごい！', 'praise'],
    ['great job', 'praise'],
    ['がんばって！', 'encourage'],
    ['keep going!', 'encourage'],
    ['はい', 'other'],
  ] as const)('reads the teacher’s %j as %s', (text, intent) => {
    expect(detectTeacherIntent(text, math('ja'))).toBe(intent);
  });
});

describe('reply engine', () => {
  it('opens once with a line that fits the bot’s role', () => {
    for (const role of ['teach', 'learn', 'share'] as const) {
      const opening = openingFor(speaker('ja', role));
      expect(JA.questions[0].openings[role]).toContain(opening?.text);
      expect(opening?.complete).toBe(false);
    }
  });

  it('moves forward only (stage and step), and completes when the student gets it', () => {
    const { replies, talk } = play(speaker('ja', 'teach'), [
      'greeting',
      'stuck',
      'unknown',
      'stuck',
      'topic',
      'correct',
      'thanks',
    ]);
    expect(replies.every((r) => r !== null)).toBe(true);
    const stages = replies.map((r) => STAGES.indexOf(r?.talk.stage ?? ''));
    expect(stages).toEqual([...stages].sort((a, b) => a - b));
    const steps = replies.map((r) => r?.talk.step ?? -1);
    expect(steps).toEqual([...steps].sort((a, b) => a - b));
    expect(talk.stage).toBe('resolved');
    expect(replies.at(-1)?.complete).toBe(true);
    expect(JA.banks.welcome).toContain(replies.at(-1)?.text); // thanks → you're welcome
    // Only the last reply completes the talk.
    expect(replies.filter((r) => r?.complete)).toHaveLength(1);
  });

  it('gives progressive hints, never the same one twice', () => {
    const { replies } = play(speaker('ja', 'teach'), ['stuck', 'stuck', 'stuck', 'explainAgain']);
    const texts = replies.map((r) => r?.text);
    expect(new Set(texts).size).toBe(texts.length);
    const steps = JA.questions[0].steps;
    expect(steps[0].hint).toContain(texts[0]);
    expect(steps[1].hint).toContain(texts[1]);
  });

  it('does not fake understanding: unclear input gets a neutral nod and a steering question', () => {
    const who = speaker('ja', 'teach');
    const reply = replyToStudent(who, newTalk(), 'unknown');
    const step = JA.questions[0].steps[0];
    expect(JA.banks.ack.polite.some((a) => reply?.text.startsWith(a))).toBe(true);
    expect(step.steer.some((s) => reply?.text.endsWith(s))).toBe(true);
    expect(reply?.complete).toBe(false);
    expect(reply?.talk.step).toBe(0); // nothing learned, nothing skipped
    for (const word of ['正解', 'わかった', 'その調子', '合ってる'])
      expect(reply?.text).not.toContain(word);
  });

  it('nudges off-topic chatter back to the problem, in character', () => {
    const reply = replyToStudent(speaker('ja', 'teach'), newTalk(), 'offTopic');
    expect(JA.banks.offTopic.some((o) => reply?.text.startsWith(o))).toBe(true);
    expect(JA.questions[0].steps[0].steer.some((s) => reply?.text.endsWith(s))).toBe(true);
  });

  it('corrects a wrong answer instead of praising it', () => {
    const reply = replyToStudent(speaker('ja', 'teach'), newTalk(), 'wrong');
    expect(JA.questions[0].wrong).toContain(reply?.text);
  });

  it('never repeats itself, and goes quiet rather than loop', () => {
    for (const role of ['teach', 'learn', 'share'] as const) {
      const { replies } = play(speaker('en', role), Array<Intent>(30).fill('unknown'));
      const said = replies.filter((r): r is Reply => r !== null).map((r) => r.text);
      expect(new Set(said).size).toBe(said.length);
      expect(said.length).toBeGreaterThan(2);
      expect(replies.at(-1)).toBeNull();
    }
  });

  it('never reuses a line another bot already said in the group', () => {
    const who = speaker('ja', 'teach');
    const first = replyToStudent(who, newTalk(), 'stuck');
    const again = replyToStudent(who, newTalk(), 'stuck', [first?.text ?? '']);
    expect(again?.text).not.toBe(first?.text);
  });

  it('as a learner, only moves on after a real explanation', () => {
    const who = speaker('ja', 'learn');
    const steps = JA.questions[0].steps;
    // Vague input or thanks before any help: asks again, no progress, no fake "got it".
    const { replies: vague, talk } = play(who, ['unknown', 'thanks', 'understood']);
    expect(talk.step).toBe(0);
    expect(vague.every((r) => !r?.complete)).toBe(true);
    // Real explanations: each step is understood in turn, then the talk closes.
    const { replies, talk: done } = play(who, ['askWhere', 'topic', 'topic', 'affirm']);
    expect(JA.questions[0].stuckPoint).toContain(replies[0]?.text);
    expect(steps[0].got).toContain(replies[1]?.text);
    expect(steps[1].got).toContain(replies[2]?.text);
    expect(replies[2]?.talk.asked).toBe(true); // 「a＝3 かな？」 — so "yes" answers it
    expect(replies[3]?.complete).toBe(true);
    expect(done.stage).toBe('resolved');
  });

  it('answers the teacher politely, honestly, and wraps up when asked', () => {
    const who = speaker('ja', 'teach');
    const t = JA.banks.teacher;
    expect(t.wait).toContain(replyToTeacher(who, newTalk(), 'wait')?.text);
    expect(JA.questions[0].steps[0].status).toContain(
      replyToTeacher(who, newTalk(), 'progress')?.text,
    );
    expect(t.stuck).toContain(replyToTeacher(who, newTalk(), 'progress', [], true)?.text);
    const finish = replyToTeacher(who, newTalk(), 'finish');
    expect(t.finish).toContain(finish?.text);
    expect(finish?.complete).toBe(true);
    const resolved: Talk = { ...newTalk(), stage: 'resolved' };
    expect(t.done).toContain(replyToTeacher(who, resolved, 'progress')?.text);
  });

  it('reacts to the student checking off or calling the teacher', () => {
    const who = speaker('en', 'share');
    const checked = eventLine(who, newTalk(), 'humanChecked');
    expect(EN.banks.humanChecked).toContain(checked?.text);
    expect(checked?.complete).toBe(true);
    expect(EN.banks.humanCalled).toContain(eventLine(who, newTalk(), 'humanCalled')?.text);
  });

  it('behaves the same in Japanese and English', () => {
    const script: Intent[] = [
      'greeting',
      'askWhere',
      'stuck',
      'offTopic',
      'topic',
      'unknown',
      'understood',
    ];
    for (const role of ['teach', 'learn', 'share'] as const) {
      const ja = play(speaker('ja', role), script).replies;
      const en = play(speaker('en', role), script).replies;
      const outline = (r: Reply | null) => (r ? [r.talk.stage, r.talk.step, r.complete] : null);
      expect(en.map(outline)).toEqual(ja.map(outline));
      for (const r of en) if (r) expect(r.text).not.toMatch(/[぀-ヿ一-鿿]/);
    }
  });
});

describe('persona voice', () => {
  it('sometimes adds the persona’s interjection, and keeps English casing right', () => {
    expect(voice('a = 3?', ['Hmm, '], 0.1)).toBe('Hmm, a = 3?');
    expect(voice('Plug in x = 2', ['Hmm, '], 0.1)).toBe('Hmm, plug in x = 2');
    expect(voice('I got a = 3', ['Hmm, '], 0.1)).toBe('Hmm, I got a = 3');
    expect(voice('a＝3 になったよ', ['うーん、'], 0.1)).toBe('うーん、a＝3 になったよ');
    // Most lines stay as written, and lines that already open with an interjection never change.
    expect(voice('Plug in x = 2', ['Hmm, '], 0.5)).toBe('Plug in x = 2');
    expect(voice('え、(1)使うの？', ['うーん、'], 0.1)).toBe('え、(1)使うの？');
    expect(voice('Oh it really works', ['Hey, '], 0.1)).toBe('Oh it really works');
  });
});
