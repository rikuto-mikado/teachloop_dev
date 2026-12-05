import type { Lang } from '@/lib/i18n';
import type {
  ChatMessageView,
  MatchInfo,
  PeerHelpView,
  Role,
  StudentAction,
} from '@/types/protocol';
import type { Line, Persona, SquadScript, StuckScript } from './content/types';
import {
  detectIntent,
  detectTeacherIntent,
  eventLine,
  INTENT_WEIGHT,
  newTalk,
  openingFor,
  replyToStudent,
  replyToTeacher,
  squadLine,
  voice,
  type Reply,
  type Speaker,
  type Talk,
  type TeacherIntent,
} from './dialogue';
import { dialogueFor, timeline, topicFor, type TimedLine, type Topic } from './demoScript';
import {
  CALL_PATIENCE_MS,
  demoCheckAt,
  demoGroupAsksSquad,
  demoGroupCalls,
  HELPER_IDLE_MS,
  replyDelay,
  SQUAD_CALL_TOO_MS,
  SQUAD_PATIENCE_MS,
} from './demoTiming';
import { hash } from './text';

/**
 * One simulated student's part in one group's talk (a new group — or a rematch — gets a
 * new `GroupTalk`). Every bot in the group runs its own copy; they stay in step because
 * they compute the same variant and timeline and react to the same server state.
 *
 * - **Bots only**: play the group's scripted variant. A "stuck" variant calls the teacher at
 *   the line where they decide to, waits, then resumes — with the teacher's help (call
 *   answered or a message in chat) or, after `CALL_PATIENCE_MS`, on their own, cancelling
 *   the call. When the teacher writes, one bot answers and the others hold their lines.
 * - **Bots only, おたすけ隊** (`demoGroupAsksSquad`): the group asks for a helper at the
 *   line where they decide to. A helper bot coaches in their chat and the group resumes
 *   once it has said its piece; a real student who comes to help is welcomed and answered
 *   (the group plays learner) until they get it. Nobody free for a while: the group works
 *   it out itself and takes the request back. Groups that also call the teacher ring them
 *   when no helper has come yet.
 * - **A real student in the group**: one bot sends a single opening suited to both roles
 *   and then only answers (reply engine, `dialogue.ts`). Bots check off once the talk
 *   resolves or the student checks off, so the group turns done unanimously. While a
 *   helper is with the group, the bots leave the talking to the helper.
 */

export interface Member {
  name: string;
  role: Role;
}

export interface GroupTalkOptions {
  /** The demo room's seed: the same for every bot in the room. */
  seed: string;
  round: number;
  title: string;
  /** The demo's language (for questions of the teacher's own). */
  lang: Lang;
  me: Member;
  persona: Persona;
  isBot: (name: string) => boolean;
  send: (action: StudentAction) => void;
  random: () => number;
  /** おたすけ隊 is on in this room (groups that ask for a helper only do so then). */
  squadOn?: boolean;
}

/** Same members in the same round = the same group, whatever order the server lists them. */
export function groupKey(round: number, info: MatchInfo, myName: string): string {
  const names = [myName, ...info.partners.map((p) => p.name)].sort();
  return `${round}:${info.groupNo}:${names.join('|')}`;
}

/** Timers on one clock, so pending steps can be cancelled or pushed back together. */
class Agenda {
  private readonly t0 = Date.now();
  private seq = 0;
  private readonly items = new Map<
    number,
    { at: number; tag: string; run: () => void; timer: ReturnType<typeof setTimeout> }
  >();

  /** Milliseconds since the group was formed (as this bot saw it). */
  now(): number {
    return Date.now() - this.t0;
  }

  at(at: number, tag: string, run: () => void): void {
    const id = ++this.seq;
    const timer = setTimeout(
      () => {
        this.items.delete(id);
        run();
      },
      Math.max(0, at - this.now()),
    );
    this.items.set(id, { at, tag, run, timer });
  }

  cancel(...tags: string[]): void {
    for (const [id, item] of this.items) {
      if (!tags.includes(item.tag)) continue;
      clearTimeout(item.timer);
      this.items.delete(id);
    }
  }

  /** Push pending steps with these tags back by `ms`, keeping their order. */
  postpone(ms: number, ...tags: string[]): void {
    for (const [id, item] of [...this.items]) {
      if (!tags.includes(item.tag)) continue;
      clearTimeout(item.timer);
      this.items.delete(id);
      this.at(item.at + ms, item.tag, item.run);
    }
  }

  clear(): void {
    for (const item of this.items.values()) clearTimeout(item.timer);
    this.items.clear();
  }
}

type Phase =
  /** Bots only, a plain script. */
  | 'talk'
  /** Bots only, stuck script: before the call / waiting for the teacher / resumed. */
  | 'before'
  | 'waiting'
  | 'after'
  /** A real student is in the group. */
  | 'human'
  | 'done';

/** A line as sent may carry a persona filler (and an English first letter lowered). */
const saysLine = (sent: string, line: string) => sent === line || sent.endsWith(line.slice(1));

export class GroupTalk {
  private readonly agenda = new Agenda();
  private readonly topic: Topic;
  private readonly key: string;
  private readonly bots: Member[];
  private readonly humans: Member[];
  /** Bots only: taps first and answers the teacher. With a student: the one bot who talks. */
  private readonly lead: string;
  private readonly speaker: Speaker;
  private phase: Phase;
  private stuck: StuckScript | null = null;
  private squad: SquadScript | null = null;
  /** Also rings the teacher (先生をよぶ) when no helper has come yet. */
  private combo = false;
  private peer: PeerHelpView | null;
  /** The helper with the group right now (bot or real student). */
  private visitBy: string | null = null;
  /** The lead's talk with a real student who came to help (the group plays learner). */
  private helperTalk: Talk = newTalk();
  private helperQueue: ChatMessageView[] = [];
  private caller: string | null = null;
  private talk: Talk = newTalk();
  /** Bots only: when the scripted talk runs (for progress reports to the teacher). */
  private span = { start: 0, end: 1 };
  private chat: readonly ChatMessageView[] = [];
  private chatOn: boolean;
  private lastSeen: number;
  private lastCall: number | null;
  private checked: boolean;
  private checkPlanned = false;
  private partnerChecked: Map<string, boolean>;
  /** This bot already used its persona interjection in this talk. */
  private voiced = false;
  private studentQueue: ChatMessageView[] = [];
  private teacherQueue: ChatMessageView[] = [];

  constructor(
    private readonly o: GroupTalkOptions,
    info: MatchInfo,
  ) {
    const members: Member[] = [o.me, ...info.partners.map(({ name, role }) => ({ name, role }))];
    this.key = groupKey(o.round, info, o.me.name);
    this.topic = topicFor(o.title, o.lang);
    this.bots = members.filter((m) => o.isBot(m.name));
    this.humans = members.filter((m) => !o.isBot(m.name));
    this.chat = info.chat ?? [];
    this.chatOn = info.chat !== null;
    this.lastSeen = Math.max(0, ...this.chat.map((m) => m.id));
    this.lastCall = info.helpCalledAt;
    this.peer = info.peerHelp;
    this.checked = info.myChecked;
    this.checkPlanned = info.myChecked;
    this.partnerChecked = new Map(info.partners.map((p) => [p.name, p.checked]));
    this.lead = this.humans.length > 0 ? this.pickTalker() : (this.sortedBots()[0] ?? o.me.name);
    this.speaker = {
      topic: this.topic,
      role: o.me.role,
      persona: o.persona,
      seed: `${o.seed}:${this.key}:${o.me.name}`,
    };

    if (info.done) {
      this.phase = 'done';
    } else if (this.humans.length > 0) {
      this.phase = 'human';
      this.startWithStudent();
    } else {
      this.phase = 'talk';
      this.startBotsOnly(info);
    }
  }

  stop(): void {
    this.agenda.clear();
  }

  /** Every new server state for this group. */
  update(info: MatchInfo): void {
    if (this.phase === 'done') return;
    if (info.done) {
      this.phase = 'done';
      this.agenda.clear();
      return;
    }
    this.chatOn = info.chat !== null;
    if (info.chat) this.chat = info.chat;
    const fresh = (info.chat ?? []).filter((m) => m.id > this.lastSeen && !m.deleted && !m.mine);
    this.lastSeen = Math.max(this.lastSeen, ...(info.chat ?? []).map((m) => m.id));
    const previousCall = this.lastCall;
    this.lastCall = info.helpCalledAt;
    const previousPeer = this.peer;
    this.peer = info.peerHelp;
    this.checked = info.myChecked;
    const newlyChecked = info.partners.filter(
      (p) => p.checked && this.partnerChecked.get(p.name) === false,
    );
    for (const p of info.partners) this.partnerChecked.set(p.name, p.checked);

    if (this.phase === 'human') {
      this.followStudent(fresh, previousCall, info.helpCalledAt, newlyChecked);
    } else {
      this.followBots(fresh, previousCall, info.helpCalledAt);
      if (this.squad) this.followSquad(previousPeer, fresh, newlyChecked);
    }
  }

  // ── Shared ──────────────────────────────────────────────────────────────────────────

  private get me(): string {
    return this.o.me.name;
  }

  private get leads(): boolean {
    return this.lead === this.me;
  }

  private sortedBots(): string[] {
    return this.bots.map((b) => b.name).sort();
  }

  /** Who speaks a script line in this group (bots fill role slots by name). */
  private speakerOf(line: { role: Role; slot: number }): string | null {
    return (
      this.bots
        .filter((b) => b.role === line.role)
        .map((b) => b.name)
        .sort()[line.slot] ?? null
    );
  }

  private readonly has = (line: { role: Role; slot: number }) => this.speakerOf(line) !== null;

  private roll(label: string): number {
    return hash(`${this.key}:${label}`);
  }

  private say(text: string): void {
    this.o.send({ type: 'student.chat_send', text });
  }

  /** What bots already said here (no bot repeats it). */
  private history(): string[] {
    return this.chat.filter((m) => !m.fromTeacher && this.o.isBot(m.name)).map((m) => m.text);
  }

  private planCheck(at: number, replace = false): void {
    if (this.checked || (this.checkPlanned && !replace)) return;
    this.agenda.cancel('check');
    this.checkPlanned = true;
    this.agenda.at(at, 'check', () => {
      if (!this.checked) this.o.send({ type: 'student.group_done', checked: true });
    });
  }

  private sendReply(reply: Reply | null): void {
    if (!reply) return;
    this.say(reply.text);
    this.talk = reply.talk;
    if (reply.complete) this.planCheck(this.agenda.now() + 1600 + this.o.random() * 1400);
  }

  // ── Bots only ───────────────────────────────────────────────────────────────────────

  /** Schedules this bot's own lines of a timed script; returns when the script ends. */
  private play(lines: readonly TimedLine[], base: number): number {
    const mine = lines.filter((line) => this.speakerOf(line) === this.me);
    const fillers = this.topic.content.banks.fillers[this.o.persona];
    for (const [i, line] of mine.entries()) {
      // After a reconnect, lines already in the chat are not said twice.
      if (this.chat.some((m) => m.mine && saysLine(m.text, line.text))) continue;
      // Persona colour at most once per talk, and never on a closing line.
      let text = line.text;
      if (!this.voiced && i < mine.length - 1) {
        text = voice(line.text, fillers, hash(`${this.key}:${this.me}:${line.text}`));
        this.voiced = text !== line.text;
      }
      this.agenda.at(base + line.at, 'line', () => this.say(text));
    }
    return base + (lines[lines.length - 1]?.at ?? 0);
  }

  private startBotsOnly(info: MatchInfo): void {
    const calls = demoGroupCalls(info.groupNo);
    const dialogue = dialogueFor({
      topic: this.topic,
      groupType: info.groupType,
      groupNo: info.groupNo,
      seed: this.o.seed,
      round: this.o.round,
      calls,
      asks: this.o.squadOn === true && demoGroupAsksSquad(info.groupNo),
    });
    if (dialogue.kind === 'squad') {
      this.startSquad(dialogue.script, calls);
      return;
    }
    if (dialogue.kind === 'plain') {
      const lines = timeline(dialogue.lines, this.key, this.has);
      const end = this.chatOn ? this.play(lines, 0) : 0;
      this.span = { start: 0, end: Math.max(1, end) };
      this.planCheck(demoCheckAt(end, this.leads, this.o.random()));
      this.markResolvedAt(end);
      return;
    }

    // Stuck: talk until they decide to call, call, then wait.
    this.phase = 'before';
    this.stuck = dialogue.script;
    const before = timeline(dialogue.script.before, `${this.key}:before`, this.has);
    const last = before[before.length - 1];
    const callAt =
      this.chatOn && last
        ? last.at + 1800 + this.roll('call') * 1200
        : 9000 + this.roll('call') * 9000;
    if (this.chatOn) this.play(before, 0);
    this.caller = (this.chatOn && last ? this.speakerOf(last) : null) ?? this.lead;
    this.agenda.at(callAt, 'call', () => {
      if (this.phase !== 'before') return;
      this.phase = 'waiting';
      if (this.caller === this.me && this.lastCall === null) {
        this.o.send({ type: 'student.help_call', active: true });
      }
    });
    this.agenda.at(callAt + CALL_PATIENCE_MS, 'patience', () => this.giveUpWaiting());
  }

  private get stuckNow(): boolean {
    return this.phase === 'before' || this.phase === 'waiting';
  }

  /** The line that ends the wait when the group works it out alone. */
  private selfMarker(): TimedLine | null {
    const afterSelf = this.stuck?.afterSelf ?? this.squad?.afterSelf;
    if (!afterSelf) return null;
    const lines = timeline(afterSelf, `${this.key}:self`, this.has, this.resumeLead());
    return lines[0] ?? null;
  }

  private resumeLead(): number {
    return 1200 + this.roll('resume') * 900;
  }

  /** Nobody came: the marker's speaker says so and cancels the call; the others follow. */
  private giveUpWaiting(): void {
    if (!this.stuckNow) return;
    if (this.squad && (this.peer?.status === 'searching' || this.peer?.status === 'helping')) {
      // A helper is being asked, or is here: no reason to give up yet.
      this.agenda.at(this.agenda.now() + 20_000, 'patience', () => this.giveUpWaiting());
      return;
    }
    const open = this.lastCall !== null || (this.squad !== null && this.peer !== null);
    if (!this.chatOn) {
      // No chat to tell each other: the lead cancels, everyone resumes on seeing it.
      if (!open) this.resume('self', false);
      else if (this.leads) this.takeBack();
      return;
    }
    const marker = this.selfMarker();
    if (!marker || this.speakerOf(marker) !== this.me) return;
    const peer = this.peer;
    this.say(marker.text);
    this.resume('self', true);
    if (open) {
      this.agenda.at(this.agenda.now() + 1500, 'cancel', () => this.takeBack(peer !== null));
    }
  }

  /** Takes back what the group asked for: the teacher's call and/or the helper request. */
  private takeBack(peer = this.peer !== null): void {
    if (this.lastCall !== null) this.o.send({ type: 'student.help_call', active: false });
    if (this.squad && peer) this.o.send({ type: 'student.peer_call', active: false });
  }

  private resume(flavor: 'teacher' | 'self' | 'helper', markerSaid: boolean): void {
    if (!this.stuckNow) return;
    const after = this.afterLines(flavor);
    if (!after) return;
    this.phase = 'after';
    this.visitBy = null;
    this.agenda.cancel('line', 'call', 'patience', 'ask', 'visit', 'helper');
    const now = this.agenda.now();
    let end = now;
    if (flavor !== 'self') this.closeOpen(now);
    if (this.chatOn) {
      const lines = timeline(after, `${this.key}:${flavor}`, this.has, this.resumeLead());
      // The marker was said just now: the rest follows at its usual distance.
      const base = markerSaid ? now - (lines[0]?.at ?? 0) : now;
      this.play(markerSaid ? lines.slice(1) : lines, base);
      end = base + (lines[lines.length - 1]?.at ?? 0);
    }
    this.span = { start: now, end: Math.max(now + 1, end) };
    this.planCheck(demoCheckAt(end, this.leads, this.o.random()), true);
    this.markResolvedAt(end);
  }

  private afterLines(flavor: 'teacher' | 'self' | 'helper'): readonly Line[] | null {
    if (this.stuck) {
      if (flavor === 'helper') return null;
      return flavor === 'teacher' ? this.stuck.afterTeacher : this.stuck.afterSelf;
    }
    if (this.squad) return flavor === 'self' ? this.squad.afterSelf : this.squad.afterHelper;
    return null;
  }

  /**
   * Helped (by the teacher or a helper): what is still open is taken back — the call by
   * whoever rang, a helper request nobody has taken yet by the lead.
   */
  private closeOpen(now: number): void {
    if (this.lastCall !== null && this.caller === this.me) {
      this.agenda.at(now + 2500, 'cancel', () => {
        if (this.lastCall !== null) this.o.send({ type: 'student.help_call', active: false });
      });
    }
    if (this.squad && this.leads && this.peer !== null && this.peer.status !== 'helping') {
      this.agenda.at(now + 2000, 'cancel', () => {
        if (this.peer !== null && this.peer.status !== 'helping') {
          this.o.send({ type: 'student.peer_call', active: false });
        }
      });
    }
  }

  // ── Bots only: おたすけ隊 ───────────────────────────────────────────────────────────

  private startSquad(script: SquadScript, combo: boolean): void {
    this.phase = 'before';
    this.squad = script;
    this.combo = combo;
    const before = timeline(script.before, `${this.key}:before`, this.has);
    const last = before[before.length - 1];
    const askAt =
      this.chatOn && last
        ? last.at + 1800 + this.roll('call') * 1200
        : 9000 + this.roll('call') * 9000;
    if (this.chatOn) this.play(before, 0);
    this.span = { start: 0, end: Math.max(1, askAt) };
    this.caller = (this.chatOn && last ? this.speakerOf(last) : null) ?? this.lead;
    this.agenda.at(askAt, 'call', () => {
      if (this.phase !== 'before') return;
      this.phase = 'waiting';
      if (this.caller === this.me && this.peer === null) {
        this.o.send({ type: 'student.peer_call', active: true });
      }
      if (this.combo) {
        this.agenda.at(askAt + SQUAD_CALL_TOO_MS, 'ask', () => this.callTeacherToo());
      }
    });
    this.agenda.at(askAt + SQUAD_PATIENCE_MS, 'patience', () => this.giveUpWaiting());
  }

  /** No helper has come yet: the group rings the teacher as well. */
  private callTeacherToo(): void {
    if (this.phase !== 'waiting' || this.peer?.status === 'helping') return;
    if (this.caller !== this.me || this.lastCall !== null) return;
    if (this.chatOn) {
      const reply = squadLine(this.speaker, this.talk, 'callToo', this.history());
      if (reply) {
        this.say(reply.text);
        this.talk = reply.talk;
      }
    }
    this.agenda.at(this.agenda.now() + 1500, 'ask', () => {
      if (this.phase === 'waiting' && this.lastCall === null && this.peer?.status !== 'helping') {
        this.o.send({ type: 'student.help_call', active: true });
      }
    });
  }

  /** The group as a learner, for a real student who came to help. */
  private get learner(): Speaker {
    return { ...this.speaker, role: 'learn' };
  }

  private followSquad(
    previous: PeerHelpView | null,
    fresh: readonly ChatMessageView[],
    newlyChecked: readonly { name: string }[],
  ): void {
    const peer = this.peer;
    const now = this.agenda.now();
    if (this.stuckNow && peer?.status === 'helping' && previous?.status !== 'helping') {
      this.helperArrived(peer.helperName ?? '');
    }
    if (this.stuckNow && previous !== null && peer === null) {
      // The visit ended before it was solved, or the request was dropped (setting off).
      if (previous.status === 'helping') this.visitEnded();
      else this.resume('self', false);
    }
    const helper = this.visitBy;
    if (this.stuckNow && helper !== null) {
      const said = fresh.filter((m) => m.fromHelper && m.name === helper && !m.deleted);
      if (this.o.isBot(helper)) {
        // The helper bot said its piece: the group carries on from there.
        const last = this.squad?.coach[1];
        if (last && said.some((m) => saysLine(m.text, last))) this.resume('helper', false);
      } else if (said.length > 0) {
        this.armIdle();
        if (this.leads) {
          this.helperQueue.push(...said);
          const latest = said[said.length - 1];
          this.agenda.cancel('helper');
          this.agenda.at(now + replyDelay(latest?.text ?? '', this.o.random()), 'helper', () =>
            this.answerHelper(),
          );
        }
      }
    }
    // The lead got it from a real helper and checked off: the others follow.
    if (newlyChecked.some((p) => p.name === this.lead) && this.stuckNow) {
      this.phase = 'after';
      this.visitBy = null;
      this.agenda.cancel('line', 'call', 'patience', 'ask', 'visit', 'helper');
      this.planCheck(now + 2500 + this.o.random() * 3500, true);
    }
  }

  private helperArrived(name: string): void {
    const now = this.agenda.now();
    this.phase = 'waiting';
    this.visitBy = name;
    this.agenda.cancel('ask', 'visit');
    if (this.o.isBot(name)) {
      // Wait for the coaching (or, without chat, for the helper's visit in person); if it
      // somehow never comes, carry on anyway.
      const wait = this.chatOn ? 30_000 : 14_000 + this.roll('visit') * 4000;
      this.agenda.at(now + wait, 'visit', () => this.resume('helper', false));
      return;
    }
    // A real student came over: welcome them, say where it is stuck, then listen.
    this.helperTalk = newTalk();
    this.helperQueue = [];
    this.armIdle();
    if (!this.chatOn) {
      this.agenda.at(now + 20_000 + this.roll('visit') * 6000, 'visit', () =>
        this.resume('helper', false),
      );
      return;
    }
    if (!this.leads) return;
    this.agenda.at(now + 2200 + this.roll('welcome') * 1200, 'visit', () => {
      if (!this.stuckNow || this.helperQueue.length > 0) return;
      const reply = squadLine(this.learner, this.helperTalk, 'welcome', this.history());
      if (reply) {
        this.say(reply.text);
        this.helperTalk = reply.talk;
      }
    });
  }

  /** A real helper went quiet: the lead lets them go after a while (with thanks). */
  private armIdle(): void {
    this.agenda.cancel('patience');
    this.agenda.at(this.agenda.now() + HELPER_IDLE_MS, 'patience', () => {
      if (!this.stuckNow || !this.leads) return;
      if (this.chatOn) {
        const reply = squadLine(this.learner, this.helperTalk, 'thanksBye', this.history());
        if (reply) this.say(reply.text);
      }
      this.agenda.at(this.agenda.now() + 1500, 'cancel', () => {
        this.o.send({ type: 'student.peer_call', active: false });
      });
    });
  }

  private answerHelper(): void {
    const queue = this.helperQueue;
    this.helperQueue = [];
    let best: { intent: ReturnType<typeof detectIntent>; weight: number } | null = null;
    for (const message of queue) {
      const intent = detectIntent(message.text, this.topic);
      const weight = INTENT_WEIGHT[intent];
      if (!best || weight >= best.weight) best = { intent, weight };
    }
    if (!best || !this.stuckNow) return;
    const reply = replyToStudent(this.learner, this.helperTalk, best.intent, this.history());
    if (!reply) return;
    this.say(reply.text);
    this.helperTalk = reply.talk;
    if (!reply.complete) return;
    // Got it: the visit has done its job; the group taps done (the lead first).
    this.phase = 'after';
    this.agenda.cancel('line', 'call', 'patience', 'ask', 'visit', 'helper');
    this.closeOpen(this.agenda.now());
    this.planCheck(this.agenda.now() + 1600 + this.o.random() * 1400, true);
  }

  /** A visit ended before the group got it: it thanks the helper and wraps up. */
  private visitEnded(): void {
    const helper = this.visitBy;
    this.visitBy = null;
    if (!this.stuckNow) return;
    this.phase = 'after';
    this.agenda.cancel('line', 'call', 'patience', 'ask', 'visit', 'helper');
    const now = this.agenda.now();
    this.closeOpen(now);
    if (this.chatOn && this.leads && helper !== null && !this.o.isBot(helper)) {
      const said = this.chat.some(
        (m) => m.mine && this.topic.content.banks.squad.thanksBye.includes(m.text),
      );
      if (!said) {
        const reply = squadLine(this.learner, this.helperTalk, 'thanksBye', this.history());
        if (reply) this.agenda.at(now + 1800, 'line', () => this.say(reply.text));
      }
    }
    this.planCheck(demoCheckAt(now, this.leads, this.o.random()), true);
  }

  /** The lead's own memory: once the script ends, the talk is resolved. */
  private markResolvedAt(end: number): void {
    if (!this.leads) return;
    this.agenda.at(end, 'mark', () => {
      this.talk = { ...this.talk, stage: 'resolved', step: this.topic.pack.steps.length - 1 };
    });
  }

  private followBots(
    fresh: readonly ChatMessageView[],
    previousCall: number | null,
    call: number | null,
  ): void {
    for (const message of fresh) {
      if (message.fromTeacher) {
        this.teacherInBotGroup(message);
        continue;
      }
      const marker = this.stuckNow ? this.selfMarker() : null;
      if (
        marker &&
        message.name === this.speakerOf(marker) &&
        saysLine(message.text, marker.text)
      ) {
        this.resume('self', true);
      }
    }
    // The teacher answered the call (came over, or cleared it on their screen).
    if (previousCall !== null && call === null && this.stuckNow) this.resume('teacher', false);
  }

  private teacherInBotGroup(message: ChatMessageView): void {
    const intent = detectTeacherIntent(message.text, this.topic);
    const now = this.agenda.now();
    const delay = 2200 + this.roll(`t${message.id}`) * 1400;
    if (this.stuckNow) {
      // "Wait a moment" / "how is it going?" get an answer; anything else is the help itself.
      if (intent === 'wait' || intent === 'progress') {
        if (this.leads)
          this.agenda.at(now + delay, 'reply', () => this.answerTeacher(intent, true));
        return;
      }
      this.resume('teacher', false);
      return;
    }
    if (this.leads) this.agenda.at(now + delay, 'reply', () => this.answerTeacher(intent, false));
    if (intent === 'finish' && !this.checked) {
      // Wrap up: no more scripted lines, everyone taps (the lead first).
      this.agenda.cancel('line');
      this.planCheck(now + delay + 1500 + (this.leads ? 0 : 2500 + this.o.random() * 3500), true);
      return;
    }
    // Leave room for the answer: the rest of the script moves back.
    this.agenda.postpone(delay + 2600, 'line', 'check', 'mark');
    this.span = { ...this.span, end: this.span.end + delay + 2600 };
  }

  private answerTeacher(intent: TeacherIntent, waiting: boolean): void {
    // How far the scripted talk has got, for an honest progress report.
    if (this.talk.stage !== 'resolved') {
      const { start, end } = this.span;
      const share = (this.agenda.now() - start) / Math.max(1, end - start);
      const step = Math.max(0, Math.min(2, Math.floor(share * 3)));
      this.talk = { ...this.talk, step: Math.max(this.talk.step, step) };
    }
    const reply = replyToTeacher(this.speaker, this.talk, intent, this.history(), waiting);
    if (!reply) return;
    this.say(reply.text);
    this.talk = reply.talk;
  }

  // ── With a real student ─────────────────────────────────────────────────────────────

  /** The bot whose role complements the student's: a teacher for a learner, and so on. */
  private pickTalker(): string {
    const student = [...this.humans].sort((a, b) => a.name.localeCompare(b.name))[0];
    const wanted: Role =
      student?.role === 'learn' ? 'teach' : student?.role === 'teach' ? 'learn' : 'share';
    const fits = this.bots
      .filter((b) => b.role === wanted)
      .map((b) => b.name)
      .sort();
    return fits[0] ?? this.sortedBots()[0] ?? this.o.me.name;
  }

  private startWithStudent(): void {
    if (!this.chatOn) {
      // No chat: nothing to say, so check off on the usual timing.
      this.planCheck(demoCheckAt(0, this.leads, this.o.random()));
      return;
    }
    if (!this.leads) return;
    this.agenda.at(2600 + this.roll('open') * 1600, 'open', () => {
      // The student spoke first: answering them is the opening.
      if (this.talk.used.length > 0 || this.studentQueue.length > 0) return;
      this.sendReply(openingFor(this.speaker, this.history()));
    });
  }

  private followStudent(
    fresh: readonly ChatMessageView[],
    previousCall: number | null,
    call: number | null,
    newlyChecked: readonly { name: string }[],
  ): void {
    const now = this.agenda.now();
    // A helper (おたすけ隊) is with the group: the talking is theirs, the bots hold back.
    const helperHere = this.peer?.status === 'helping';
    if (this.leads) {
      for (const message of fresh) {
        if (message.fromTeacher) this.teacherQueue.push(message);
        else if (!helperHere && !message.fromHelper && !this.o.isBot(message.name)) {
          this.studentQueue.push(message);
        }
      }
      if (this.studentQueue.length > 0 && fresh.some((m) => this.studentQueue.includes(m))) {
        // Wait for a pause in their typing, then answer once.
        const latest = this.studentQueue[this.studentQueue.length - 1];
        this.agenda.cancel('student');
        this.agenda.at(now + replyDelay(latest?.text ?? '', this.o.random()), 'student', () =>
          this.answerStudent(),
        );
      }
      if (fresh.some((m) => m.fromTeacher)) {
        this.agenda.cancel('teacher');
        this.agenda.at(now + 2200 + this.o.random() * 1400, 'teacher', () =>
          this.answerTeacherHere(),
        );
      }
      if (previousCall === null && call !== null && this.chatOn) {
        this.agenda.at(now + 2000 + this.o.random() * 1200, 'event', () => {
          this.sendReply(eventLine(this.speaker, this.talk, 'humanCalled', this.history()));
        });
      }
    }

    for (const partner of newlyChecked) {
      if (!this.o.isBot(partner.name)) this.studentChecked();
      else if (partner.name === this.lead) {
        // The talking bot checked off: the other bots follow.
        this.planCheck(now + 2500 + this.o.random() * 3500);
      }
    }
  }

  private answerStudent(): void {
    const queue = this.studentQueue;
    this.studentQueue = [];
    // Several messages in a row: answer the weightiest (the latest on a tie).
    let best: { intent: ReturnType<typeof detectIntent>; weight: number } | null = null;
    for (const message of queue) {
      const intent = detectIntent(message.text, this.topic);
      const weight = INTENT_WEIGHT[intent];
      if (!best || weight >= best.weight) best = { intent, weight };
    }
    if (!best) return;
    this.sendReply(replyToStudent(this.speaker, this.talk, best.intent, this.history()));
  }

  private answerTeacherHere(): void {
    const message = this.teacherQueue[this.teacherQueue.length - 1];
    this.teacherQueue = [];
    if (!message) return;
    const intent = detectTeacherIntent(message.text, this.topic);
    this.sendReply(replyToTeacher(this.speaker, this.talk, intent, this.history()));
  }

  /** The student tapped 教え合い完了: the bots follow (the talking one says so first). */
  private studentChecked(): void {
    if (this.checked || this.checkPlanned) return;
    const now = this.agenda.now();
    if (!this.leads) {
      this.planCheck(now + 3000 + this.o.random() * 3500);
      return;
    }
    if (this.chatOn && this.talk.stage !== 'resolved') {
      this.agenda.at(now + 1800, 'event', () => {
        const reply = eventLine(this.speaker, this.talk, 'humanChecked', this.history());
        if (reply) {
          this.say(reply.text);
          this.talk = reply.talk;
        }
      });
    }
    this.planCheck(now + 3400 + this.o.random() * 1500);
  }
}
