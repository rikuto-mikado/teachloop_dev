import { WS_BASE_URL } from '@/lib/config';
import { RoomSocket } from '@/lib/socket';
import type { Choice, MatchInfo, StudentAction, StudentView, TeacherView } from '@/types/protocol';
import type { Lang } from '@/lib/i18n';
import { checkStage } from '../student/logic';
import type { Persona } from './content/types';
import { demoClassWideCheckAt } from './demoTiming';
import { GroupTalk, groupKey } from './groupTalk';
import { SquadDuty, type SquadHint, type SquadLedger } from './squadBot';

/**
 * Demo mode: simulated students that join the demo room over real WebSockets and play
 * the student side (answer, talk in their group, finish teaching). They speak the same
 * protocol as phones do, so the teacher sees exactly what a real class looks like. What a
 * bot says in its group lives in `groupTalk.ts` (+ `dialogue.ts`, `content/`); its
 * おたすけ隊 side (standby, offers, visits) in `squadBot.ts`.
 */

/** A 30-student class: skills spread from 0.1 to 0.95, so every kind of answer appears. */
const BOTS = [
  { name: 'あおい', en: 'Ava', skill: 0.85 },
  { name: 'はると', en: 'Ben', skill: 0.3 },
  { name: 'ゆい', en: 'Chloe', skill: 0.7 },
  { name: 'そうた', en: 'Dan', skill: 0.15 },
  { name: 'ひなた', en: 'Ella', skill: 0.55 },
  { name: 'れん', en: 'Finn', skill: 0.9 },
  { name: 'さくら', en: 'Grace', skill: 0.4 },
  { name: 'いつき', en: 'Henry', skill: 0.6 },
  { name: 'みお', en: 'Ivy', skill: 0.75 },
  { name: 'ゆうと', en: 'Jack', skill: 0.25 },
  { name: 'こはる', en: 'Kate', skill: 0.5 },
  { name: 'はやと', en: 'Leo', skill: 0.8 },
  { name: 'めい', en: 'Mia', skill: 0.35 },
  { name: 'かいと', en: 'Noah', skill: 0.65 },
  { name: 'りこ', en: 'Olivia', skill: 0.2 },
  { name: 'ひろと', en: 'Paul', skill: 0.95 },
  { name: 'ことね', en: 'Quinn', skill: 0.45 },
  { name: 'たいが', en: 'Ryan', skill: 0.1 },
  { name: 'あかり', en: 'Sophie', skill: 0.7 },
  { name: 'りく', en: 'Tom', skill: 0.55 },
  { name: 'つむぎ', en: 'Uma', skill: 0.3 },
  { name: 'しょう', en: 'Victor', skill: 0.85 },
  { name: 'のあ', en: 'Wendy', skill: 0.6 },
  { name: 'だいち', en: 'Xavier', skill: 0.4 },
  { name: 'ゆな', en: 'Yuki', skill: 0.75 },
  { name: 'こうき', en: 'Zach', skill: 0.2 },
  { name: 'ちひろ', en: 'Amy', skill: 0.65 },
  { name: 'けんた', en: 'Ethan', skill: 0.5 },
  { name: 'すず', en: 'Lily', skill: 0.9 },
  { name: 'みなと', en: 'Max', skill: 0.35 },
] as const;

export const DEMO_BOT_COUNT = BOTS.length;
const BOT_NAMES = new Set<string>(BOTS.flatMap((b) => [b.name, b.en]));
const isBot = (name: string) => BOT_NAMES.has(name);

/**
 * What the bots read off the teacher's console (they run in the same tab): whether a real
 * student is on おたすけ隊 standby, and which groups have one in them.
 */
export function squadHintFrom(host: () => TeacherView | null): SquadHint {
  const groups = () => {
    const view = host();
    return view?.status === 'MATCHED' ? view.groups : [];
  };
  return {
    humanStandby: () =>
      groups().some((g) => g.members.some((m) => m.squad === 'standby' && !isBot(m.name))),
    groupHasHuman: (groupNo) =>
      groups()
        .find((g) => g.groupNo === groupNo)
        ?.members.some((m) => !isBot(m.name)) ?? false,
  };
}

/** Light tone variety, so 30 bots do not sound like clones. */
const PERSONAS: readonly Persona[] = ['casual', 'polite', 'thoughtful'];
export function demoPersona(index: number): Persona {
  return PERSONAS[(index * 7 + 1) % PERSONAS.length] ?? 'casual';
}

/** `seed` is random per demo room, so nobody can guess (and impersonate) a bot's id. */
export function demoStudentId(seed: string, index: number): string {
  return `demo_${seed}_${index}`;
}

/** Weighted pick: stronger students say "ok" more often, weaker ones "help". */
export function pickChoice(skill: number, roll: number): Choice {
  const ok = 0.15 + 0.6 * skill;
  const help = Math.max(0.05, 0.6 - 0.55 * skill);
  if (roll < ok) return 'ok';
  if (roll < ok + help) return 'help';
  return 'unsure';
}

/**
 * もう一回チェック: after teaching, most learners move up a step (that is the point of
 * peer teaching); weaker students sometimes stay where they were.
 */
export function pickRecheck(first: Choice, skill: number, roll: number): Choice {
  if (first === 'ok') return 'ok';
  const stay = 0.35 - 0.25 * skill;
  if (roll < stay) return first;
  if (first === 'help' && roll < stay + 0.3) return 'unsure';
  return 'ok';
}

const between = (min: number, max: number, random: () => number) =>
  Math.round(min + random() * (max - min));

class DemoBot {
  private readonly socket: RoomSocket<StudentView>;
  private readonly name: string;
  private phase = '';
  private group = '';
  private talk: GroupTalk | null = null;
  private recheckPlanned = false;
  private timers: ReturnType<typeof setTimeout>[] = [];
  private readonly duty: SquadDuty;

  constructor(
    roomCode: string,
    private readonly seed: string,
    private readonly index: number,
    private readonly random: () => number,
    private readonly lang: Lang,
    hint: SquadHint,
    ledger: SquadLedger,
  ) {
    const bot = BOTS[index] ?? BOTS[0];
    this.name = lang === 'en' ? bot.en : bot.name;
    this.duty = new SquadDuty({
      seed,
      lang,
      name: this.name,
      persona: demoPersona(index),
      isBot,
      send: (action) => this.send(action),
      random,
      hint,
      ledger,
    });
    this.socket = new RoomSocket<StudentView>({
      url: `${WS_BASE_URL}/ws/rooms/${roomCode}/`,
      hello: () => ({
        type: 'hello',
        role: 'student',
        studentId: demoStudentId(seed, index),
        name: this.name,
      }),
      onState: (view) => this.onState(view, bot.skill),
      onConnection: () => undefined,
      onTerminal: () => this.stop(),
    });
  }

  start(): void {
    this.socket.start();
  }

  stop(): void {
    this.clear();
    this.duty.stop();
    this.socket.stop();
  }

  private clear(): void {
    for (const t of this.timers) clearTimeout(t);
    this.timers = [];
    this.talk?.stop();
    this.talk = null;
  }

  private later(ms: number, action: () => void): void {
    this.timers.push(setTimeout(action, ms));
  }

  private readonly send = (action: StudentAction): void => {
    this.socket.request(action).catch(() => undefined);
  };

  private onState(view: StudentView, skill: number): void {
    this.duty.update(view);
    const phase = `${view.round}:${view.status}`;
    if (phase !== this.phase) {
      this.phase = phase;
      this.group = '';
      this.clear();
      if (view.status === 'ANSWERING' && view.myAnswer === null) {
        // Some students think longer than others.
        this.later(between(1500, 9000, this.random), () => {
          this.send({ type: 'student.answer', choice: pickChoice(skill, this.random()) });
        });
      }
    }

    const info = view.matchInfo;
    if (view.status !== 'MATCHED' || !info) return;
    if (info.groupType === 'all_help') {
      // The class-wide group talks with the teacher, not in chat: each just checks off.
      const key = `${view.round}:${info.groupNo}:all_help`;
      if (key !== this.group) {
        this.group = key;
        this.recheckPlanned = false;
        this.clear();
        if (!info.myChecked) {
          this.later(demoClassWideCheckAt(this.random()), () => {
            this.send({ type: 'student.group_done', checked: true });
          });
        }
      }
      this.planRecheck(view, info, skill);
      return;
    }
    if (info.partners.length === 0) return;

    const key = groupKey(view.round, info, view.myName);
    if (key !== this.group || !this.talk) {
      // A new group (incl. a rematch): a new talk.
      this.group = key;
      this.recheckPlanned = false;
      this.clear();
      this.talk = new GroupTalk(
        {
          seed: this.seed,
          round: view.round,
          title: view.title,
          lang: this.lang,
          me: { name: view.myName, role: info.myRole },
          persona: demoPersona(this.index),
          isBot,
          send: this.send,
          random: this.random,
          squadOn: view.helperSquadEnabled,
        },
        info,
      );
      return;
    }
    this.talk.update(info);
    this.planRecheck(view, info, skill);
  }

  /** もう一回チェック once this bot's teaching is over (same gate as a real phone). */
  private planRecheck(view: StudentView, info: MatchInfo, skill: number): void {
    if (!view.recheckEnabled || view.myRecheck !== null || this.recheckPlanned) return;
    if (checkStage(info) !== 'finished') return;
    this.recheckPlanned = true;
    const first = view.myAnswer;
    if (!first) return;
    this.later(between(1800, 6500, this.random), () => {
      this.send({ type: 'student.recheck', choice: pickRecheck(first, skill, this.random()) });
    });
  }
}

/**
 * Starts all bots with a staggered entrance; returns a stop function. `host` reads the
 * teacher's latest view (for おたすけ隊: see `squadHintFrom`).
 */
export function startDemoBots(
  roomCode: string,
  seed: string,
  lang: Lang,
  host: () => TeacherView | null = () => null,
  random: () => number = Math.random,
): () => void {
  const hint = squadHintFrom(host);
  const ledger: SquadLedger = new Map();
  const bots: DemoBot[] = [];
  const joins: ReturnType<typeof setTimeout>[] = [];
  BOTS.forEach((_, index) => {
    joins.push(
      setTimeout(
        () => {
          const bot = new DemoBot(roomCode, seed, index, random, lang, hint, ledger);
          bots.push(bot);
          bot.start();
        },
        // ~8 s for the whole class to walk in: fast enough to start, slow enough to watch.
        600 + index * 250 + random() * 400,
      ),
    );
  });
  return () => {
    for (const j of joins) clearTimeout(j);
    for (const bot of bots) bot.stop();
  };
}
