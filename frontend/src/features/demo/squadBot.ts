import type { Lang } from '@/lib/i18n';
import type { ChatMessageView, SquadVisit, StudentAction, StudentView } from '@/types/protocol';
import type { Persona } from './content/types';
import {
  detectIntent,
  INTENT_WEIGHT,
  newTalk,
  replyToStudent,
  squadLine,
  type Speaker,
  type Talk,
} from './dialogue';
import { squadScriptFor, topicFor } from './demoScript';
import {
  HELPER_IDLE_MS,
  HELPER_VISIT_MAX_MS,
  replyDelay,
  SQUAD_JOIN_SHARE,
  squadJoinDelay,
  squadOfferAnswer,
} from './demoTiming';
import { hash } from './text';

/**
 * One simulated student's おたすけ隊 side (the helper's view): once its own group is done it
 * may join standby, it answers offers, and while visiting a group it coaches in that
 * group's chat. The server does the rest — dispatch, relays, and the loop back to standby
 * when the visit ends — so the bots play exactly what phones would.
 *
 * - **Bot groups** ask for help with a script (`groupTalk.ts`); the helper says that
 *   script's two coaching lines, and the visit ends when the group finishes.
 * - **A group with a real student**: the helper greets them and answers what they write
 *   (reply engine, as the one who explains); once they get it, it says goodbye and
 *   finishes the visit itself.
 */

/** What the bots learn from the teacher's console (they run in the same tab). */
export interface SquadHint {
  /** A real student is on standby right now, free to be asked. */
  humanStandby(): boolean;
  /** The group (current round) has a real student in it. */
  groupHasHuman(groupNo: number): boolean;
}

/** Bots answering offers share this, so passes per request stay bounded. */
export type SquadLedger = Map<string, number>;

/** The part of the student's view the おたすけ隊 side reads. */
export type DutyView = Pick<StudentView, 'round' | 'title' | 'squad'>;

export interface SquadDutyOptions {
  seed: string;
  lang: Lang;
  name: string;
  persona: Persona;
  isBot: (name: string) => boolean;
  send: (action: StudentAction) => void;
  random: () => number;
  hint: SquadHint;
  ledger: SquadLedger;
}

/** Whether this bot volunteers for おたすけ隊 this round (the same answer every time). */
export function wantsToHelp(seed: string, round: number, name: string): boolean {
  return hash(`${seed}:${round}:${name}:squad`) < SQUAD_JOIN_SHARE;
}

/** The two coaching lines for a bot group's request (it asked with this script). */
export function coachLines(o: {
  title: string;
  lang: Lang;
  seed: string;
  round: number;
  groupNo: number;
  groupType: 'teach_pair' | 'share' | 'all_help';
}): readonly [string, string] {
  const topic = topicFor(o.title, o.lang);
  return squadScriptFor({ ...o, topic }).coach;
}

export class SquadDuty {
  private timers: ReturnType<typeof setTimeout>[] = [];
  private visitTimers: ReturnType<typeof setTimeout>[] = [];
  private round = -1;
  private joinPlanned = false;
  private offerKey = '';
  private visitKey = '';
  private lastSeen = 0;
  private talk: Talk = newTalk();
  private queue: ChatMessageView[] = [];
  private finishing = false;
  private idle: ReturnType<typeof setTimeout> | null = null;
  private reply: ReturnType<typeof setTimeout> | null = null;

  constructor(private readonly o: SquadDutyOptions) {}

  stop(): void {
    this.clear();
  }

  private clear(): void {
    for (const t of this.timers) clearTimeout(t);
    this.timers = [];
    this.endVisit();
    this.offerKey = '';
    this.joinPlanned = false;
  }

  private endVisit(): void {
    for (const t of this.visitTimers) clearTimeout(t);
    this.visitTimers = [];
    if (this.idle) clearTimeout(this.idle);
    if (this.reply) clearTimeout(this.reply);
    this.idle = null;
    this.reply = null;
    this.visitKey = '';
    this.queue = [];
    this.finishing = false;
  }

  private later(ms: number, run: () => void): void {
    this.timers.push(setTimeout(run, ms));
  }

  private visitLater(ms: number, run: () => void): void {
    this.visitTimers.push(setTimeout(run, ms));
  }

  private roll(label: string): number {
    return hash(`${this.o.seed}:${this.round}:${this.o.name}:${label}`);
  }

  /** Every new server state for this bot. */
  update(view: DutyView): void {
    if (view.round !== this.round) {
      this.clear();
      this.round = view.round;
    }
    const squad = view.squad;
    if (!squad) {
      // Not offered (squad off, own group not done, or not MATCHED): nothing to do.
      if (this.visitKey) this.endVisit();
      this.joinPlanned = false;
      return;
    }
    if (squad.status !== 'helping' && this.visitKey) this.endVisit();

    switch (squad.status) {
      case 'off':
        this.planJoin();
        return;
      case 'standby':
        this.joinPlanned = false;
        return;
      case 'offered':
        if (squad.offer) this.answerOffer(squad.offer.groupNo, squad.offer.expiresAt);
        return;
      case 'helping':
        if (squad.visit) this.visit(view, squad.visit);
        return;
    }
  }

  private planJoin(): void {
    if (this.joinPlanned || !wantsToHelp(this.o.seed, this.round, this.o.name)) return;
    this.joinPlanned = true;
    this.later(squadJoinDelay(this.roll('join')), () => {
      this.o.send({ type: 'student.squad_join', active: true });
    });
  }

  private answerOffer(groupNo: number, expiresAt: number): void {
    const key = `${this.round}:${groupNo}:${expiresAt}`;
    if (key === this.offerKey) return;
    this.offerKey = key;
    const request = `${this.round}:${groupNo}`;
    const answer = squadOfferAnswer({
      humanInGroup: this.o.hint.groupHasHuman(groupNo),
      humanStandby: this.o.hint.humanStandby(),
      deferred: this.o.ledger.get(`defer:${request}`) ?? 0,
      passed: this.o.ledger.get(`pass:${request}`) ?? 0,
      roll: this.roll(`offer:${groupNo}:${expiresAt}`),
    });
    if (answer.reason === 'defer' || answer.reason === 'pass') {
      const k = `${answer.reason}:${request}`;
      this.o.ledger.set(k, (this.o.ledger.get(k) ?? 0) + 1);
    }
    this.later(answer.delay, () => {
      this.o.send({ type: 'student.squad_respond', groupNo, accept: answer.accept });
    });
  }

  // ── Visiting ────────────────────────────────────────────────────────────────────────

  private visit(view: DutyView, visit: SquadVisit): void {
    const key = `${this.round}:${visit.groupNo}:${visit.since}`;
    const chat = visit.chat;
    const humans = visit.members.filter((m) => !this.o.isBot(m.name));
    const topic = topicFor(view.title, this.o.lang);
    const speaker: Speaker = {
      topic,
      role: 'teach',
      persona: this.o.persona,
      seed: `${this.o.seed}:${key}:${this.o.name}`,
    };
    if (key !== this.visitKey) {
      this.endVisit();
      this.visitKey = key;
      this.talk = newTalk();
      this.lastSeen = Math.max(0, ...(chat ?? []).map((m) => m.id));
      this.startVisit(view, visit, humans.length > 0, speaker);
      return;
    }
    if (!chat || humans.length === 0) return;
    // A group with a real student: answer what they write (debounced, one reply a burst).
    const fresh = chat.filter(
      (m) => m.id > this.lastSeen && !m.mine && !m.deleted && !m.fromTeacher && !m.fromHelper,
    );
    this.lastSeen = Math.max(this.lastSeen, ...chat.map((m) => m.id));
    const theirs = fresh.filter((m) => !this.o.isBot(m.name));
    if (theirs.length === 0 || this.finishing) return;
    this.queue.push(...theirs);
    this.armIdle(speaker, chat);
    // Wait for a pause in their typing, then answer once.
    const latest = theirs[theirs.length - 1];
    if (this.reply) clearTimeout(this.reply);
    this.reply = setTimeout(
      () => this.answer(speaker, chat),
      replyDelay(latest?.text ?? '', this.o.random()),
    );
  }

  private startVisit(
    view: DutyView,
    visit: SquadVisit,
    withStudent: boolean,
    speaker: Speaker,
  ): void {
    const chat = visit.chat;
    // Never stays forever: the group normally finishes (and ends the visit) long before.
    this.visitLater(HELPER_VISIT_MAX_MS, () => this.finish(speaker, chat));
    if (!chat) return;
    const mine = (text: string) => chat.some((m) => m.mine && m.text === text);
    if (!withStudent) {
      const [first, second] = coachLines({
        title: view.title,
        lang: this.o.lang,
        seed: this.o.seed,
        round: this.round,
        groupNo: visit.groupNo,
        groupType: visit.groupType,
      });
      // Read the room, then coach: typing time grows with the length of the line.
      const at1 = 2400 + this.roll('coach') * 1400 + 1400 + first.length * 45;
      const at2 = at1 + 1600 + second.length * 55 + this.roll('coach2') * 1200;
      if (!mine(first)) this.visitLater(at1, () => this.say(first));
      if (!mine(second)) this.visitLater(at2, () => this.say(second));
      return;
    }
    this.armIdle(speaker, chat);
    this.visitLater(2200 + this.roll('hello') * 1400, () => {
      if (this.talk.used.length > 0 || this.queue.length > 0) return;
      const reply = squadLine(speaker, this.talk, 'hello', this.history(chat));
      if (!reply) return;
      this.say(reply.text);
      this.talk = reply.talk;
    });
  }

  private say(text: string): void {
    this.o.send({ type: 'student.chat_send', text, visit: true });
  }

  /** What bots already said in the visited group (none of it is said again). */
  private history(chat: readonly ChatMessageView[]): string[] {
    return chat.filter((m) => !m.fromTeacher && this.o.isBot(m.name)).map((m) => m.text);
  }

  /** The student went quiet: say goodbye and head back after a while. */
  private armIdle(speaker: Speaker, chat: readonly ChatMessageView[]): void {
    if (this.idle) clearTimeout(this.idle);
    this.idle = setTimeout(() => this.finish(speaker, chat), HELPER_IDLE_MS);
  }

  private answer(speaker: Speaker, chat: readonly ChatMessageView[]): void {
    const queue = this.queue;
    this.queue = [];
    if (queue.length === 0 || this.finishing) return;
    let best: { intent: ReturnType<typeof detectIntent>; weight: number } | null = null;
    for (const message of queue) {
      const intent = detectIntent(message.text, speaker.topic);
      const weight = INTENT_WEIGHT[intent];
      if (!best || weight >= best.weight) best = { intent, weight };
    }
    if (!best) return;
    if (best.intent === 'thanks' || best.intent === 'understood') {
      // They got it: a warm goodbye, then back to standby.
      this.finish(speaker, chat);
      return;
    }
    const reply = replyToStudent(speaker, this.talk, best.intent, this.history(chat));
    if (!reply) return;
    this.say(reply.text);
    this.talk = reply.talk;
  }

  /** `chat` null = chat is off: the helper just heads back. */
  private finish(speaker: Speaker, chat: readonly ChatMessageView[] | null): void {
    if (this.finishing || !this.visitKey) return;
    this.finishing = true;
    const bye = chat ? squadLine(speaker, this.talk, 'bye', this.history(chat)) : null;
    if (bye) this.say(bye.text);
    this.visitLater(bye ? 2600 : 0, () => this.o.send({ type: 'student.squad_finish' }));
  }
}
