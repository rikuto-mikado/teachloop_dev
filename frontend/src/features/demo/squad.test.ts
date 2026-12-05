import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  GroupType,
  MatchInfo,
  PeerHelpView,
  Role,
  SquadView,
  StudentAction,
} from '@/types/protocol';
import { JA } from './content/ja';
import { demoPersona } from './demoBots';
import { demoPlan } from './demoPlan';
import { squadScriptFor, topicFor } from './demoScript';
import { SQUAD_DEFERRALS, squadOfferAnswer, SQUAD_PATIENCE_MS } from './demoTiming';
import { GroupTalk } from './groupTalk';
import { coachLines, SquadDuty, wantsToHelp, type SquadLedger } from './squadBot';

/**
 * A tiny stand-in for the server's おたすけ隊 (overlay model, oldest-first dispatch, one
 * offer per group and per helper, never re-offering a helper who passed) plus the groups'
 * chat, calls and check-offs. Every bot runs its own `GroupTalk` + `SquadDuty` against it,
 * exactly like the real bots do over WebSockets.
 */
const BOTS = [
  ...['あおい', 'はると', 'ゆい', 'そうた', 'ひなた', 'れん'],
  ...Array.from({ length: 12 }, (_, i) => `f${i}`),
];
const isBot = (name: string) => BOTS.includes(name);
const SEED = 'k3j9x0a1b2c3';
const TITLE = demoPlan('ja')[0] ?? '';
const TOPIC = topicFor(TITLE, 'ja');

interface Member {
  name: string;
  role: Role;
}
interface Message {
  id: number;
  name: string;
  text: string;
  fromHelper: boolean;
}
interface Group {
  groupNo: number;
  type: GroupType;
  members: Member[];
  chat: Message[];
  checked: Set<string>;
  done: boolean;
  call: number | null;
  peer: {
    requestedAt: number;
    offerTo: string | null;
    helper: string | null;
    since: number | null;
    declined: Set<string>;
  } | null;
}
interface Helper {
  status: 'standby' | 'offered' | 'helping';
  groupNo: number | null;
}

class FakeClass {
  readonly groups: Group[];
  readonly squad = new Map<string, Helper>();
  readonly helped = new Map<string, number>();
  readonly offers: { name: string; groupNo: number; accept?: boolean }[] = [];
  readonly calls: number[] = [];
  readonly talks = new Map<string, GroupTalk>();
  readonly duties = new Map<string, SquadDuty>();
  readonly ledger: SquadLedger = new Map();
  private nextId = 1;
  private pick = 0;

  constructor(groups: { type: GroupType; members: Member[]; done?: boolean }[]) {
    this.groups = groups.map((g, i) => ({
      groupNo: i + 1,
      type: g.type,
      members: g.members,
      chat: [],
      checked: new Set(g.done ? g.members.map((m) => m.name) : []),
      done: g.done ?? false,
      call: null,
      peer: null,
    }));
    for (const group of this.groups) {
      group.members.forEach((m, index) => {
        if (!isBot(m.name)) return;
        const send = (action: StudentAction) => this.apply(m.name, action);
        this.duties.set(
          m.name,
          new SquadDuty({
            seed: SEED,
            lang: 'ja',
            name: m.name,
            persona: demoPersona(index),
            isBot,
            send,
            random: () => 0.5,
            hint: {
              humanStandby: () =>
                [...this.squad].some(([name, h]) => !isBot(name) && h.status === 'standby'),
              groupHasHuman: (no) =>
                this.groups[no - 1]?.members.some((x) => !isBot(x.name)) ?? false,
            },
            ledger: this.ledger,
          }),
        );
        if (group.done) return;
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
              isBot,
              send,
              random: () => 0.5,
              squadOn: true,
            },
            this.infoFor(m.name),
          ),
        );
      });
    }
    setTimeout(() => this.broadcast(), 0);
  }

  groupOf(name: string): Group {
    const group = this.groups.find((g) => g.members.some((m) => m.name === name));
    if (!group) throw new Error(`no group for ${name}`);
    return group;
  }

  peerView(group: Group): PeerHelpView | null {
    const p = group.peer;
    if (!p) return null;
    return {
      status: p.helper ? 'helping' : p.offerTo ? 'searching' : 'waiting',
      requestedAt: p.requestedAt,
      helperName: p.helper,
      since: p.since,
    };
  }

  chatFor(group: Group, name: string) {
    return group.chat.map((m) => ({
      ...m,
      at: m.id,
      fromTeacher: false,
      mine: m.name === name,
      deleted: false,
    }));
  }

  infoFor(name: string): MatchInfo {
    const group = this.groupOf(name);
    const me = group.members.find((m) => m.name === name);
    return {
      groupNo: group.groupNo,
      groupType: group.type,
      myRole: me?.role ?? 'share',
      done: group.done,
      myChecked: group.checked.has(name),
      checkedCount: group.checked.size,
      memberCount: group.members.length,
      partners: group.members
        .filter((m) => m.name !== name)
        .map((m) => ({ name: m.name, role: m.role, checked: group.checked.has(m.name) })),
      chat: this.chatFor(group, name),
      helpCalledAt: group.call,
      helpOrder: group.call === null ? null : 1,
      peerHelp: this.peerView(group),
      squadStandby: [...this.squad.values()].filter((h) => h.status === 'standby').length,
    };
  }

  squadFor(name: string): SquadView | null {
    if (!this.groupOf(name).done) return null;
    const h = this.squad.get(name);
    const target = h?.groupNo ? this.groups[h.groupNo - 1] : undefined;
    return {
      status: h?.status ?? 'off',
      missed: false,
      offer:
        h?.status === 'offered' && target
          ? { groupNo: target.groupNo, groupType: target.type, expiresAt: 15_000, durationSec: 15 }
          : null,
      visit:
        h?.status === 'helping' && target
          ? {
              groupNo: target.groupNo,
              groupType: target.type,
              since: target.peer?.since ?? 0,
              members: target.members,
              chat: this.chatFor(target, name),
            }
          : null,
    };
  }

  /** The server applies an action and broadcasts (a moment later, like the network). */
  apply(name: string, action: StudentAction): void {
    const group = this.groupOf(name);
    const helper = this.squad.get(name);
    switch (action.type) {
      case 'student.chat_send': {
        const target = action.visit ? this.groups[(helper?.groupNo ?? 0) - 1] : group;
        if (!target || (action.visit && helper?.status !== 'helping')) break;
        target.chat.push({
          id: this.nextId++,
          name,
          text: action.text,
          fromHelper: !!action.visit,
        });
        break;
      }
      case 'student.help_call':
        if (action.active && group.call === null) this.calls.push(group.groupNo);
        group.call = action.active ? (group.call ?? Date.now()) : null;
        break;
      case 'student.group_done':
        group.checked.add(name);
        if (group.members.every((m) => group.checked.has(m.name))) {
          group.done = true;
          group.call = null;
          this.endPeer(group);
        }
        break;
      case 'student.squad_join':
        if (action.active && group.done && !helper) {
          this.squad.set(name, { status: 'standby', groupNo: null });
        }
        break;
      case 'student.squad_respond': {
        const target = this.groups[action.groupNo - 1];
        if (!helper || helper.status !== 'offered' || !target?.peer) break;
        if (target.peer.offerTo !== name) break;
        const offer = [...this.offers].reverse().find((o) => o.name === name);
        if (offer) offer.accept = action.accept;
        target.peer.offerTo = null;
        if (action.accept) {
          helper.status = 'helping';
          target.peer.helper = name;
          target.peer.since = Date.now();
          this.helped.set(name, (this.helped.get(name) ?? 0) + 1);
        } else {
          target.peer.declined.add(name);
          helper.status = 'standby';
          helper.groupNo = null;
        }
        break;
      }
      case 'student.squad_finish': {
        const target = helper?.groupNo ? this.groups[helper.groupNo - 1] : undefined;
        if (helper?.status === 'helping' && target) this.endPeer(target);
        break;
      }
      case 'student.peer_call':
        if (!action.active) this.endPeer(group);
        else if (!group.done && !group.peer) {
          group.peer = {
            requestedAt: Date.now(),
            offerTo: null,
            helper: null,
            since: null,
            declined: new Set(),
          };
        }
        break;
      default:
        break;
    }
    this.dispatch();
    setTimeout(() => this.broadcast(), 0);
  }

  endPeer(group: Group): void {
    const p = group.peer;
    if (!p) return;
    for (const name of [p.offerTo, p.helper]) {
      const h = name ? this.squad.get(name) : undefined;
      if (h) {
        h.status = 'standby';
        h.groupNo = null;
      }
    }
    group.peer = null;
  }

  /** Oldest request first, to a free helper who has not passed on it (in turn, not random). */
  dispatch(): void {
    const open = this.groups
      .filter((g) => g.peer && !g.peer.offerTo && !g.peer.helper && !g.done)
      .sort((a, b) => (a.peer?.requestedAt ?? 0) - (b.peer?.requestedAt ?? 0));
    for (const group of open) {
      const p = group.peer;
      if (!p) continue;
      const free = [...this.squad]
        .filter(([name, h]) => h.status === 'standby' && !p.declined.has(name))
        .map(([name]) => name);
      const name = free[this.pick++ % Math.max(1, free.length)];
      const h = name ? this.squad.get(name) : undefined;
      if (!name || !h) continue;
      h.status = 'offered';
      h.groupNo = group.groupNo;
      p.offerTo = name;
      this.offers.push({ name, groupNo: group.groupNo });
    }
  }

  broadcast(): void {
    for (const [name, talk] of this.talks) talk.update(this.infoFor(name));
    for (const [name, duty] of this.duties) {
      duty.update({ round: 1, title: TITLE, squad: this.squadFor(name) });
    }
  }

  group(groupNo: number): Group {
    const group = this.groups[groupNo - 1];
    if (!group) throw new Error(`no group ${groupNo}`);
    return group;
  }

  /** Stops the bots of a group in its tracks (keeps it busy: nobody there volunteers). */
  freeze(groupNo: number): void {
    for (const m of this.group(groupNo).members) this.talks.get(m.name)?.stop();
  }

  texts(groupNo: number): string[] {
    return this.groups[groupNo - 1]?.chat.map((m) => m.text) ?? [];
  }

  helperTexts(groupNo: number): string[] {
    return this.groups[groupNo - 1]?.chat.filter((m) => m.fromHelper).map((m) => m.text) ?? [];
  }

  stop(): void {
    for (const talk of this.talks.values()) talk.stop();
    for (const duty of this.duties.values()) duty.stop();
  }
}

const said = (sent: readonly string[], line: string) =>
  sent.some((s) => s === line || s.endsWith(line.slice(1)));

let room: FakeClass | null = null;
beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  room?.stop();
  room = null;
  vi.useRealTimers();
});

/** Groups 1–2 are done (their bots may volunteer); group 3 asks おたすけ隊 (`groupNo % 4 === 3`). */
const finished = (names: string[]) =>
  [0, 2].map((i) => ({
    type: 'share' as const,
    done: true,
    members: names.slice(i, i + 2).map((name) => ({ name, role: 'share' as const })),
  }));
const asking = [
  { name: 'あおい', role: 'teach' as const },
  { name: 'はると', role: 'learn' as const },
];

describe('おたすけ隊 in the demo: volunteers', () => {
  it('a realistic share of finished bots volunteers, the same every time', () => {
    const names = Array.from({ length: 30 }, (_, i) => `bot${i}`);
    const share = names.filter((n) => wantsToHelp(SEED, 1, n)).length / names.length;
    expect(share).toBeGreaterThan(0.3);
    expect(share).toBeLessThan(0.8);
    expect(wantsToHelp(SEED, 1, 'bot3')).toBe(wantsToHelp(SEED, 1, 'bot3'));
  });

  it('answers offers: mostly yes, now and then a pass, and steps aside for a real student', () => {
    const rolls = Array.from({ length: 20 }, (_, i) => i / 20);
    const answers = rolls.map((roll) =>
      squadOfferAnswer({ humanInGroup: false, humanStandby: false, deferred: 0, passed: 0, roll }),
    );
    const passes = answers.filter((a) => !a.accept).length;
    expect(passes).toBeGreaterThan(0);
    expect(passes).toBeLessThan(rolls.length / 2);
    // Answers take a realistic beat; going is 2–4 s.
    for (const a of answers.filter((x) => x.accept)) {
      expect(a.delay).toBeGreaterThanOrEqual(2000);
      expect(a.delay).toBeLessThanOrEqual(4000);
    }
    // At most one pass per request: after that, everyone goes.
    for (const roll of rolls) {
      expect(
        squadOfferAnswer({ humanInGroup: false, humanStandby: false, deferred: 0, passed: 1, roll })
          .accept,
      ).toBe(true);
    }
    // A real student on standby: bots pass (bounded), so the offer can reach the student.
    for (let deferred = 0; deferred <= SQUAD_DEFERRALS; deferred++) {
      const a = squadOfferAnswer({
        humanInGroup: false,
        humanStandby: true,
        deferred,
        passed: 1,
        roll: 0.9,
      });
      expect(a.accept).toBe(deferred >= SQUAD_DEFERRALS);
    }
    // A real student asked: go at once.
    const quick = squadOfferAnswer({
      humanInGroup: true,
      humanStandby: true,
      deferred: 0,
      passed: 0,
      roll: 0.1,
    });
    expect(quick.accept).toBe(true);
    expect(quick.delay).toBeLessThan(2500);
  });
});

describe('おたすけ隊 in the demo: a bots-only group', () => {
  it('asks, a volunteer comes and coaches, the group finishes, the helper loops back', () => {
    room = new FakeClass([
      ...finished(['ゆい', 'そうた', 'ひなた', 'れん']),
      { type: 'teach_pair', members: asking },
    ]);
    vi.advanceTimersByTime(150_000);
    const g3 = room.group(3);
    const helper = room.offers.find((o) => o.accept)?.name;
    expect(helper).toBeDefined();
    // The helper's coaching is the group's own sticking point, then the group carries on.
    const coach = coachLines({
      title: TITLE,
      lang: 'ja',
      seed: SEED,
      round: 1,
      groupNo: 3,
      groupType: 'teach_pair',
    });
    const script = squadScriptFor({
      topic: TOPIC,
      groupType: 'teach_pair',
      groupNo: 3,
      seed: SEED,
      round: 1,
    });
    expect(room.helperTexts(3).slice(0, 2)).toEqual([...coach]);
    const texts = room.texts(3);
    const lastBefore = script.before.filter((l) => l.slot === 0).at(-1)?.text ?? '';
    const firstAfter = script.afterHelper[0]?.text ?? '';
    expect(said(texts, lastBefore)).toBe(true);
    expect(said(texts, firstAfter)).toBe(true);
    expect(texts.findIndex((t) => t === coach[1])).toBeLessThan(
      texts.findIndex((t) => t.endsWith(firstAfter.slice(1))),
    );
    expect(g3.done).toBe(true);
    expect(g3.peer).toBeNull();
    // Back on standby, ready for the next group; the visit counted.
    expect(room.squad.get(helper ?? '')?.status).toBe('standby');
    expect(room.helped.get(helper ?? '')).toBe(1);
  });

  it('works it out alone (taking the request back) when nobody volunteers', () => {
    // Groups 1–2 are still working (nobody is free to volunteer).
    room = new FakeClass([
      ...finished(['ゆい', 'そうた', 'ひなた', 'れん']).map((g) => ({ ...g, done: false })),
      { type: 'teach_pair', members: asking },
    ]);
    room.freeze(1);
    room.freeze(2);
    vi.advanceTimersByTime(SQUAD_PATIENCE_MS + 60_000);
    const script = squadScriptFor({
      topic: TOPIC,
      groupType: 'teach_pair',
      groupNo: 3,
      seed: SEED,
      round: 1,
    });
    expect(said(room.texts(3), script.afterSelf[0]?.text ?? '')).toBe(true);
    expect(room.group(3).peer).toBeNull();
    expect(room.group(3).done).toBe(true);
    expect(room.offers).toEqual([]);
  });

  it('also rings the teacher (group 7) when no helper came, and takes the call back once helped', () => {
    // Groups 1–6 are still working; group 7 asks and, with nobody free, rings the teacher.
    const busy = (i: number) => ({
      type: 'share' as const,
      members: [
        { name: `f${2 * i}`, role: 'share' as const },
        { name: `f${2 * i + 1}`, role: 'share' as const },
      ],
    });
    room = new FakeClass([
      ...[0, 1, 2, 3, 4, 5].map(busy),
      { type: 'teach_pair', members: asking },
    ]);
    for (const no of [1, 2, 3, 4, 5, 6]) room.freeze(no);
    vi.advanceTimersByTime(45_000);
    expect(room.calls).toEqual([7]);
    expect(room.texts(7).some((t) => JA.banks.squad.callToo.includes(t))).toBe(true);
    // Group 1 finishes and volunteers: the call row now has a helper with that group…
    const g1 = room.group(1);
    g1.done = true;
    for (const m of g1.members) g1.checked.add(m.name);
    for (const m of g1.members) room.apply(m.name, { type: 'student.squad_join', active: true });
    vi.advanceTimersByTime(12_000);
    expect(room.group(7).peer?.helper).not.toBeNull();
    expect(room.group(7).call).not.toBeNull();
    // …who coaches; the group carries on, takes the teacher's call back and finishes.
    vi.advanceTimersByTime(80_000);
    expect(room.helperTexts(7).length).toBeGreaterThanOrEqual(2);
    expect(room.group(7).call).toBeNull();
    expect(room.group(7).done).toBe(true);
  });
});

describe('おたすけ隊 in the demo: with a real student', () => {
  it('offers a struggling bot group to a real student on standby, and talks with them', () => {
    room = new FakeClass([
      {
        type: 'share',
        done: true,
        members: [
          { name: 'ゆい', role: 'share' },
          { name: 'みく', role: 'share' },
        ],
      },
      {
        type: 'share',
        done: true,
        members: [
          { name: 'ひなた', role: 'share' },
          { name: 'れん', role: 'share' },
        ],
      },
      { type: 'teach_pair', members: asking },
    ]);
    // Two bots on standby first, then the student.
    room.squad.set('ゆい', { status: 'standby', groupNo: null });
    room.squad.set('ひなた', { status: 'standby', groupNo: null });
    room.apply('みく', { type: 'student.squad_join', active: true });
    vi.advanceTimersByTime(40_000);
    // Bots passed so the offer could reach the student.
    const toStudent = room.offers.find((o) => o.name === 'みく');
    expect(toStudent?.groupNo).toBe(3);
    expect(room.offers.filter((o) => o.name !== 'みく').every((o) => o.accept === false)).toBe(
      true,
    );
    room.apply('みく', { type: 'student.squad_respond', groupNo: 3, accept: true });
    vi.advanceTimersByTime(6000);
    // The group welcomes the helper and says where it is stuck.
    const welcome = room.texts(3).at(-1) ?? '';
    expect(JA.banks.squad.welcome.some((w) => welcome.startsWith(w))).toBe(true);
    // The student explains step by step; the group (as learner) follows, then finishes.
    for (const text of ['(1)の答えを使ってみて', 'x=2 を代入すると 3a-4=5 になるよ', 'a=3 だね']) {
      room.apply('みく', { type: 'student.chat_send', text, visit: true });
      vi.advanceTimersByTime(9000);
    }
    vi.advanceTimersByTime(30_000);
    expect(room.group(3).done).toBe(true);
    expect(room.squad.get('みく')?.status).toBe('standby');
  });

  it('sends a bot at once when a real student’s group asks, and the bots there hold back', () => {
    room = new FakeClass([
      ...finished(['ゆい', 'そうた', 'ひなた', 'れん']),
      {
        type: 'teach_pair',
        members: [
          { name: 'あおい', role: 'teach' },
          { name: 'みく', role: 'learn' },
        ],
      },
    ]);
    for (const name of ['ゆい', 'そうた', 'ひなた', 'れん']) {
      room.squad.set(name, { status: 'standby', groupNo: null });
    }
    vi.advanceTimersByTime(8000); // あおい's opening to the student
    const before = room.texts(3).length;
    room.apply('みく', { type: 'student.peer_call', active: true });
    vi.advanceTimersByTime(3000);
    const offer = room.offers[0];
    expect(offer?.accept).toBe(true); // within ~2 s
    vi.advanceTimersByTime(5000);
    expect(JA.banks.squad.hello).toContain(room.helperTexts(3)[0]);
    room.apply('みく', { type: 'student.chat_send', text: 'わからない…' });
    vi.advanceTimersByTime(8000);
    expect(room.helperTexts(3).length).toBe(2); // the helper answered (a hint)
    room.apply('みく', { type: 'student.chat_send', text: 'わかった！ありがとう' });
    vi.advanceTimersByTime(10_000);
    expect(JA.banks.squad.bye).toContain(room.helperTexts(3).at(-1));
    // The group's own bot left the talking to the helper.
    const fromAoi = room
      .group(3)
      .chat.slice(before)
      .filter((m) => m.name === 'あおい');
    expect(fromAoi).toEqual([]);
    // The visit ended: the helper is back on standby, the request closed.
    expect(room.squad.get(offer?.name ?? '')?.status).toBe('standby');
    expect(room.group(3).peer).toBeNull();
  });
});

describe('おたすけ隊 in the demo: cleanup', () => {
  it('drops pending steps on a new round or when the squad turns off', () => {
    const sent: StudentAction[] = [];
    const duty = new SquadDuty({
      seed: SEED,
      lang: 'ja',
      name: BOTS.find((n) => wantsToHelp(SEED, 1, n)) ?? '',
      persona: 'casual',
      isBot,
      send: (a) => sent.push(a),
      random: () => 0.5,
      hint: { humanStandby: () => false, groupHasHuman: () => false },
      ledger: new Map(),
    });
    const off: SquadView = { status: 'off', missed: false, offer: null, visit: null };
    duty.update({ round: 1, title: TITLE, squad: off });
    duty.update({ round: 2, title: TITLE, squad: null }); // next question before it joined
    vi.advanceTimersByTime(20_000);
    expect(sent).toEqual([]);
    duty.update({ round: 2, title: TITLE, squad: off });
    duty.update({ round: 2, title: TITLE, squad: null }); // the teacher turned it off
    vi.advanceTimersByTime(20_000);
    expect(sent).toEqual([]);
    duty.stop();
  });
});
