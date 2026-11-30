import { WS_BASE_URL } from '@/lib/config';
import { RoomSocket } from '@/lib/socket';
import type { Choice, Role, StudentAction, StudentView } from '@/types/protocol';
import type { Lang } from '@/lib/i18n';
import { replies, scriptFor, timeline, type Line } from './demoScript';

/**
 * Demo mode: simulated students that join the demo room over real WebSockets and play
 * the student side (answer, chat a little, finish teaching). They speak the same protocol
 * as phones do, so the teacher sees exactly what a real class looks like.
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

/**
 * Every third group (1, 4, 7, …) rings for the teacher once, so every demo shows 先生をよぶ
 * and, with ~12 groups in a 30-student class, a short queue behind the +N pill.
 */
export function demoGroupCalls(groupNo: number): boolean {
  return groupNo % 3 === 1;
}

const between = (min: number, max: number, random: () => number) =>
  Math.round(min + random() * (max - min));

class DemoBot {
  private readonly socket: RoomSocket<StudentView>;
  private phase = '';
  private group = '';
  private lastSeenMessage = 0;
  private recheckPlanned = false;
  private timers: ReturnType<typeof setTimeout>[] = [];

  constructor(
    roomCode: string,
    seed: string,
    index: number,
    private readonly random: () => number,
    private readonly lang: Lang,
  ) {
    const bot = BOTS[index] ?? BOTS[0];
    this.socket = new RoomSocket<StudentView>({
      url: `${WS_BASE_URL}/ws/rooms/${roomCode}/`,
      hello: () => ({
        type: 'hello',
        role: 'student',
        studentId: demoStudentId(seed, index),
        name: lang === 'en' ? bot.en : bot.name,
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
    this.socket.stop();
  }

  private clear(): void {
    for (const t of this.timers) clearTimeout(t);
    this.timers = [];
  }

  private later(ms: number, action: () => void): void {
    this.timers.push(setTimeout(action, ms));
  }

  private send(action: StudentAction): void {
    this.socket.request(action).catch(() => undefined);
  }

  private onState(view: StudentView, skill: number): void {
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
    if (view.status !== 'MATCHED' || !info || info.partners.length === 0) return;
    if (info.groupType === 'all_help') return;

    const me = { name: view.myName, role: info.myRole };
    const members = [me, ...info.partners];
    const key = `${view.round}:${info.groupNo}:${members
      .map((m) => m.name)
      .sort()
      .join('|')}`;
    // Bots split the script by role slot; the first bot by name speaks for the group.
    const bots = members.filter((m) => BOT_NAMES.has(m.name));
    const slotOf = (member: { name: string; role: Role }) =>
      bots
        .filter((m) => m.role === member.role)
        .map((m) => m.name)
        .sort()
        .indexOf(member.name);
    const leader = bots.map((m) => m.name).sort()[0] === me.name;

    if (key !== this.group) {
      // New groups (incl. a rematch): plan this group's conversation.
      this.group = key;
      this.recheckPlanned = false;
      this.clear();
      this.lastSeenMessage = Math.max(0, ...(info.chat ?? []).map((m) => m.id));
      const has = (line: Line) => bots.filter((m) => m.role === line.role).length > line.slot;
      const lines = timeline(
        scriptFor(view.title, info.groupType === 'teach_pair', this.lang),
        key,
        has,
      );
      if (info.chat !== null && !info.done) {
        for (const line of lines) {
          if (line.role === me.role && line.slot === slotOf(me)) {
            this.later(line.at, () => {
              this.send({ type: 'student.chat_send', text: line.text });
            });
          }
        }
      }
      if (leader && !info.done) {
        const talked = info.chat !== null ? (lines[lines.length - 1]?.at ?? 0) : 0;
        const doneAt =
          talked > 0
            ? talked + between(3500, 7000, this.random)
            : between(14_000, 36_000, this.random);
        this.later(doneAt, () => {
          this.send({ type: 'student.group_done' });
        });
        // Some groups get stuck midway and ring for the teacher (先生をよぶ).
        if (info.helpCalledAt === null && demoGroupCalls(info.groupNo)) {
          this.later(Math.round(doneAt * (0.25 + 0.2 * this.random())), () => {
            this.send({ type: 'student.help_call', active: true });
          });
        }
      }
      return;
    }

    // もう一回チェック once the group has finished teaching.
    if (view.recheckEnabled && info.done && view.myRecheck === null && !this.recheckPlanned) {
      this.recheckPlanned = true;
      const first = view.myAnswer;
      if (first) {
        this.later(between(1800, 6500, this.random), () => {
          this.send({ type: 'student.recheck', choice: pickRecheck(first, skill, this.random()) });
        });
      }
    }

    // Someone real (a phone in the demo room, or the teacher) wrote: the leader answers.
    for (const message of info.chat ?? []) {
      if (message.id <= this.lastSeenMessage) continue;
      this.lastSeenMessage = message.id;
      if (!leader || message.mine || message.deleted) continue;
      if (!message.fromTeacher && BOT_NAMES.has(message.name)) continue;
      const pool = replies(this.lang, message.fromTeacher);
      const text = pool[Math.floor(this.random() * pool.length)] ?? pool[0] ?? '';
      this.later(between(2200, 4200, this.random), () => {
        this.send({ type: 'student.chat_send', text });
      });
    }
  }
}

/** Starts all bots with a staggered entrance; returns a stop function. */
export function startDemoBots(
  roomCode: string,
  seed: string,
  lang: Lang,
  random: () => number = Math.random,
): () => void {
  const bots: DemoBot[] = [];
  const joins: ReturnType<typeof setTimeout>[] = [];
  BOTS.forEach((_, index) => {
    joins.push(
      setTimeout(
        () => {
          const bot = new DemoBot(roomCode, seed, index, random, lang);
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
