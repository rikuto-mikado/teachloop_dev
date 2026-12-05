import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GroupType, MatchInfo, Role, StudentAction } from '@/types/protocol';
import { JA } from './content/ja';
import { demoPersona } from './demoBots';
import { demoPlan } from './demoPlan';
import { dialogueFor, topicFor } from './demoScript';
import { CALL_PATIENCE_MS } from './demoTiming';
import { GroupTalk } from './groupTalk';

/**
 * A tiny stand-in for the server: one group, its chat, its call and its check-offs. Every
 * bot runs its own `GroupTalk` against it, exactly like the real bots do over WebSockets.
 */
const BOT_NAMES = new Set(['あおい', 'はると', 'ゆい', 'そうた']);
const SEED = 'k3j9x0a1b2c3';
const TITLE = demoPlan('ja')[0] ?? '';

interface Message {
  id: number;
  name: string;
  text: string;
  fromTeacher: boolean;
}

class FakeRoom {
  chat: Message[] = [];
  call: number | null = null;
  checked = new Set<string>();
  done = false;
  chatOn = true;
  readonly talks = new Map<string, GroupTalk>();

  constructor(
    readonly groupNo: number,
    readonly groupType: GroupType,
    readonly members: { name: string; role: Role }[],
    chatOn = true,
  ) {
    this.chatOn = chatOn;
    members.forEach((m, index) => {
      if (!BOT_NAMES.has(m.name)) return;
      this.talks.set(
        m.name,
        new GroupTalk(
          {
            seed: SEED,
            round: 1,
            title: TITLE,
            lang: 'ja',
            me: m,
            persona: demoPersona(index),
            isBot: (name) => BOT_NAMES.has(name),
            send: (action) => this.apply(m.name, action),
            random: () => 0.5,
          },
          this.infoFor(m.name),
        ),
      );
    });
  }

  infoFor(name: string): MatchInfo {
    const me = this.members.find((m) => m.name === name);
    const active = this.members.length;
    return {
      groupNo: this.groupNo,
      groupType: this.groupType,
      myRole: me?.role ?? 'share',
      done: this.done,
      myChecked: this.checked.has(name),
      checkedCount: this.checked.size,
      memberCount: active,
      partners: this.members
        .filter((m) => m.name !== name)
        .map((m) => ({ name: m.name, role: m.role, checked: this.checked.has(m.name) })),
      chat: this.chatOn
        ? this.chat.map((m) => ({
            ...m,
            at: m.id,
            mine: !m.fromTeacher && m.name === name,
            fromHelper: false,
            deleted: false,
          }))
        : null,
      helpCalledAt: this.call,
      helpOrder: this.call === null ? null : 1,
      peerHelp: null,
      squadStandby: 0,
    };
  }

  /** The server applies an action and broadcasts (a moment later, like the network). */
  apply(name: string, action: StudentAction): void {
    if (action.type === 'student.chat_send') {
      if (!this.chatOn) return;
      this.chat.push({ id: this.chat.length + 1, name, text: action.text, fromTeacher: false });
    } else if (action.type === 'student.help_call') {
      this.call = action.active ? (this.call ?? Date.now()) : null;
    } else if (action.type === 'student.group_done') {
      if (action.checked) this.checked.add(name);
      if (this.members.every((m) => this.checked.has(m.name))) {
        this.done = true;
        this.call = null;
      }
    }
    setTimeout(() => this.broadcast(), 0);
  }

  broadcast(): void {
    for (const [name, talk] of this.talks) talk.update(this.infoFor(name));
  }

  teacherSays(text: string): void {
    this.chat.push({ id: this.chat.length + 1, name: '', text, fromTeacher: true });
    setTimeout(() => this.broadcast(), 0);
  }

  resolveCall(): void {
    this.call = null;
    setTimeout(() => this.broadcast(), 0);
  }

  /** A real student (a phone in the demo room). */
  studentSays(name: string, text: string): void {
    this.apply(name, { type: 'student.chat_send', text });
  }

  studentChecks(name: string): void {
    this.apply(name, { type: 'student.group_done', checked: true });
  }

  texts(): string[] {
    return this.chat.map((m) => m.text);
  }

  stop(): void {
    for (const talk of this.talks.values()) talk.stop();
  }
}

/** A sent line may carry a persona filler in front. */
const said = (sent: readonly string[], line: string) =>
  sent.some((s) => s === line || s.endsWith(line));
const inOrder = (sent: readonly string[], lines: readonly string[]) => {
  const at = lines.map((line) => sent.findIndex((s) => s === line || s.endsWith(line)));
  return at.every((i) => i >= 0) && at.every((i, k) => k === 0 || i > (at[k - 1] ?? -1));
};

let room: FakeRoom | null = null;
beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  room?.stop();
  room = null;
  vi.useRealTimers();
});

describe('a bots-only group', () => {
  const pair = [
    { name: 'あおい', role: 'teach' as const },
    { name: 'はると', role: 'learn' as const },
  ];
  const stuckScript = (groupNo: number) => {
    const d = dialogueFor({
      topic: topicFor(TITLE, 'ja'),
      groupType: 'teach_pair',
      groupNo,
      seed: SEED,
      round: 1,
      calls: true,
    });
    if (d.kind !== 'stuck') throw new Error('expected a stuck script');
    return d.script;
  };
  const has = (line: { slot: number }) => line.slot === 0; // two bots: slot 0 only

  it('plays its own variant in order, then checks off one by one until done', () => {
    room = new FakeRoom(2, 'teach_pair', pair);
    vi.advanceTimersByTime(90_000);
    const d = dialogueFor({
      topic: topicFor(TITLE, 'ja'),
      groupType: 'teach_pair',
      groupNo: 2,
      seed: SEED,
      round: 1,
      calls: false,
    });
    if (d.kind !== 'plain') throw new Error('expected a plain script');
    const script = d.lines.filter(has).map((l) => l.text);
    expect(inOrder(room.texts(), script)).toBe(true);
    expect(room.texts()).toHaveLength(script.length);
    // Persona colour: at most one interjection per bot, never on its closing line.
    for (const name of ['あおい', 'はると']) {
      const sent = room.chat.filter((m) => m.name === name).map((m) => m.text);
      expect(sent.filter((t) => !script.includes(t)).length).toBeLessThanOrEqual(1);
      expect(script).toContain(sent.at(-1));
    }
    expect(room.done).toBe(true);
    expect(room.call).toBeNull();
  });

  it('calls the teacher right after deciding to, waits, and resumes once the call is answered', () => {
    room = new FakeRoom(1, 'teach_pair', pair);
    const script = stuckScript(1);
    vi.advanceTimersByTime(60_000);
    expect(
      inOrder(
        room.texts(),
        script.before.filter(has).map((l) => l.text),
      ),
    ).toBe(true);
    expect(room.call).not.toBeNull();
    // Waiting: nobody celebrates while the call is open (well within the group's patience).
    const before = room.texts().length;
    vi.advanceTimersByTime(15_000);
    expect(room.texts()).toHaveLength(before);
    expect(room.checked.size).toBe(0);

    room.resolveCall();
    vi.advanceTimersByTime(60_000);
    expect(
      inOrder(
        room.texts(),
        script.afterTeacher.filter(has).map((l) => l.text),
      ),
    ).toBe(true);
    expect(script.afterSelf.some((l) => said(room?.texts() ?? [], l.text))).toBe(false);
    expect(room.done).toBe(true);
  });

  it('works it out alone (and takes the call back) when nobody comes', () => {
    room = new FakeRoom(1, 'teach_pair', pair);
    const script = stuckScript(1);
    vi.advanceTimersByTime(30_000 + CALL_PATIENCE_MS);
    expect(said(room.texts(), script.afterSelf[0]?.text ?? '')).toBe(true);
    vi.advanceTimersByTime(60_000);
    expect(
      inOrder(
        room.texts(),
        script.afterSelf.filter(has).map((l) => l.text),
      ),
    ).toBe(true);
    expect(script.afterTeacher.some((l) => said(room?.texts() ?? [], l.text))).toBe(false);
    expect(room.call).toBeNull();
    expect(room.done).toBe(true);
  });

  it('answers "wait a moment" but keeps waiting; help in chat resumes the talk and clears the call', () => {
    room = new FakeRoom(4, 'teach_pair', pair);
    const script = stuckScript(4);
    vi.advanceTimersByTime(60_000);
    expect(room.call).not.toBeNull();
    room.teacherSays('ちょっと待っててね');
    vi.advanceTimersByTime(20_000);
    const waited = room.texts().slice(-1)[0] ?? '';
    expect(JA.banks.teacher.wait).toContain(waited);
    expect(script.afterTeacher.some((l) => said(room?.texts() ?? [], l.text))).toBe(false);

    room.teacherSays('(1)の答えを使ってみて');
    vi.advanceTimersByTime(60_000);
    expect(
      inOrder(
        room.texts(),
        script.afterTeacher.filter(has).map((l) => l.text),
      ),
    ).toBe(true);
    expect(room.call).toBeNull();
    expect(room.done).toBe(true);
  });

  it('lets one bot answer the teacher mid-talk while the others hold their lines', () => {
    room = new FakeRoom(2, 'teach_pair', pair);
    vi.advanceTimersByTime(8_000);
    room.teacherSays('がんばって！');
    vi.advanceTimersByTime(90_000);
    const replies = room.texts().filter((t) => JA.banks.teacher.encourage.includes(t));
    expect(replies).toHaveLength(1);
    // No script line lands on top of the answer.
    const answer = room.texts().indexOf(replies[0] ?? '');
    const teacher = room.chat.findIndex((m) => m.fromTeacher);
    expect(answer).toBe(teacher + 1);
    expect(room.done).toBe(true);
  });

  it('wraps up when the teacher asks the group to finish', () => {
    room = new FakeRoom(2, 'teach_pair', pair);
    vi.advanceTimersByTime(6_000);
    room.teacherSays('終わったら完了押してね');
    vi.advanceTimersByTime(15_000);
    expect(room.texts().some((t) => JA.banks.teacher.finish.includes(t))).toBe(true);
    expect(room.done).toBe(true);
  });
});

describe('a group with a real student', () => {
  const withStudent = (studentRole: Role, botRole: Role) => [
    { name: 'あおい', role: botRole },
    { name: 'ひかり', role: studentRole },
  ];

  it('opens with one role-aware message, then waits instead of monologuing', () => {
    room = new FakeRoom(2, 'teach_pair', withStudent('learn', 'teach'));
    vi.advanceTimersByTime(120_000);
    expect(room.texts()).toHaveLength(1);
    expect(JA.questions[0].openings.teach).toContain(room.texts()[0]);
    expect(room.checked.size).toBe(0);
  });

  it('answers what the student says, once per burst, and checks off when they get it', () => {
    room = new FakeRoom(2, 'teach_pair', withStudent('learn', 'teach'));
    vi.advanceTimersByTime(6_000);
    room.studentSays('ひかり', 'わからない…');
    room.studentSays('ひかり', 'どうすればいい？');
    vi.advanceTimersByTime(8_000);
    expect(room.texts()).toHaveLength(4); // opening, 2 messages, one answer
    expect(JA.questions[0].steps[0].hint).toContain(room.texts()[3]);

    room.studentSays('ひかり', 'わかった！ありがとう');
    vi.advanceTimersByTime(10_000);
    expect(JA.banks.welcome).toContain(room.texts().at(-1)); // thanked → you're welcome
    expect(room.checked.has('あおい')).toBe(true);
    expect(room.done).toBe(false); // unanimous: the student still has to tap

    room.studentChecks('ひかり');
    vi.advanceTimersByTime(1_000);
    expect(room.done).toBe(true);
  });

  it('lets the student explain to a learner bot, which only learns from real explanations', () => {
    room = new FakeRoom(2, 'teach_pair', withStudent('teach', 'learn'));
    vi.advanceTimersByTime(6_000);
    expect(JA.questions[0].openings.learn).toContain(room.texts()[0]);
    room.studentSays('ひかり', 'うーん');
    vi.advanceTimersByTime(8_000);
    expect(JA.banks.clarify.some((c) => room?.texts().at(-1)?.startsWith(c))).toBe(true);
    room.studentSays('ひかり', '(1)の答えのx=2を代入するんだよ');
    vi.advanceTimersByTime(8_000);
    expect(JA.questions[0].steps[0].got).toContain(room.texts().at(-1));
  });

  it('follows the student when they check off first, and the other bots follow too', () => {
    room = new FakeRoom(2, 'teach_pair', [
      { name: 'あおい', role: 'teach' },
      { name: 'はると', role: 'learn' },
      { name: 'ひかり', role: 'learn' },
    ]);
    vi.advanceTimersByTime(6_000);
    room.studentChecks('ひかり');
    vi.advanceTimersByTime(15_000);
    expect(JA.banks.humanChecked).toContain(room.texts().at(-1));
    expect(room.done).toBe(true);
    // Only the talking bot spoke (the opening and the sign-off).
    expect(room.chat.every((m) => m.name === 'あおい' || m.name === 'ひかり')).toBe(true);
  });

  it('never calls the teacher for the student, but keeps them company when they do', () => {
    room = new FakeRoom(1, 'teach_pair', withStudent('learn', 'teach'));
    vi.advanceTimersByTime(90_000);
    expect(room.call).toBeNull();
    room.apply('ひかり', { type: 'student.help_call', active: true });
    vi.advanceTimersByTime(5_000);
    expect(JA.banks.humanCalled).toContain(room.texts().at(-1));
  });

  it('keeps quiet (and checks off on the usual timing) when chat is off', () => {
    room = new FakeRoom(2, 'teach_pair', withStudent('learn', 'teach'), false);
    vi.advanceTimersByTime(30_000);
    expect(room.chat).toHaveLength(0);
    expect(room.checked.has('あおい')).toBe(true);
  });
});
