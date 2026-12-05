import type { Role } from '@/types/protocol';

/**
 * Demo dialogue content. Japanese and English are two values of one `DemoContent` type,
 * with the same structure line by line (role slots line up, so every group plays the same
 * timing in either language). Text only — no logic lives here.
 */

export interface Line {
  role: Role;
  /** Which member of that role speaks (0 = first by name). Slot 1+ lines may be skipped. */
  slot: number;
  text: string;
}

export const T = (text: string, slot = 0): Line => ({ role: 'teach', slot, text });
export const L = (text: string, slot = 0): Line => ({ role: 'learn', slot, text });
export const S = (text: string, slot = 0): Line => ({ role: 'share', slot, text });

/**
 * A group that gets stuck and rings for the teacher (先生をよぶ). The call goes out right
 * after the last `before` line; the talk then waits for the teacher and resumes with
 * `afterTeacher` (they answered the call or wrote in chat) or, if nobody comes for a
 * while, with `afterSelf` (the group works it out and cancels the call itself).
 */
export interface StuckScript {
  before: Line[];
  /** Starts by thanking the teacher — whether they came over or wrote in chat. */
  afterTeacher: Line[];
  /** Starts with the line that cancels the call. */
  afterSelf: Line[];
}

/**
 * A group that gets stuck and asks おたすけ隊 (a classmate who finished) to come over. The
 * request goes out right after the last `before` line. A visiting helper bot says `coach`
 * (problem-aware, warm); the group then resumes with `afterHelper`, which opens with a plain
 * "thanks" so it also fits when the teacher stepped in instead. If nobody comes for a while,
 * `afterSelf` (starting with the line that takes the request back).
 */
export interface SquadScript {
  before: Line[];
  /** Said by the visiting helper (not a member): two short lines. */
  coach: [string, string];
  afterHelper: Line[];
  afterSelf: Line[];
}

export interface ScriptSet {
  /** teach_pair groups: 3–4 variants with different sticking points. */
  teaching: Line[][];
  /** share groups (everyone understood): 2–3 variants. */
  checking: Line[][];
  /** teach_pair groups that call the teacher. */
  stuckTeaching: StuckScript[];
  /** share groups that call the teacher. */
  stuckChecking: StuckScript[];
  /** teach_pair groups that ask おたすけ隊. */
  squadTeaching: SquadScript[];
  /** share groups that ask おたすけ隊. */
  squadChecking: SquadScript[];
}

/** One step of the question's reasoning, as the reply engine walks through it. */
export interface Step {
  /** A helper explains this step. */
  hint: string[];
  /** A short question that steers the talk back to this step. */
  steer: string[];
  /** A learner asks about this step. */
  ask: string[];
  /** A learner gets this step (after a real explanation). */
  got: string[];
  /** Polite progress report to the teacher while on this step. */
  status: string[];
}

export interface QuestionPack {
  scripts: ScriptSet;
  /** Words that show a message is about this question (matched loosely, both languages). */
  keywords: string[];
  /** Exactly three steps: start → work it out → check. */
  steps: [Step, Step, Step];
  /** First message to a real student, by the bot's own role. */
  openings: Record<Role, string[]>;
  /** A learner bot says where it is stuck. */
  stuckPoint: string[];
  /** A share bot tells what it found / how it went. */
  sharePoint: string[];
  /** Answer checks (questions with one right answer only; empty otherwise). */
  correct: string[];
  wrong: string[];
}

export type Persona = 'casual' | 'polite' | 'thoughtful';

/** Lines that fit any question. */
export interface Banks {
  greet: string[];
  /** Neutral acknowledgements for messages the bot did not clearly understand. */
  ack: Record<Persona, string[]>;
  /** Interjections a persona sometimes puts in front of a scripted line. */
  fillers: Record<Persona, string[]>;
  /** A helper answers "where are you stuck?" — it is fine itself. */
  selfOk: string[];
  /** On a clear, on-topic message. */
  onTrack: string[];
  /** Learner bot: the explanation was unclear. */
  clarify: string[];
  /** Learner bot: the human is stuck too. */
  together: string[];
  /** Learner bot: the human says they get it, the bot does not yet. */
  notYet: string[];
  offTopic: string[];
  keepGoing: string[];
  /** Helper closes after the human says they understood (then checks off). */
  close: string[];
  /** Helper closes after the human thanked it (then checks off). */
  welcome: string[];
  /** Learner bot closes after understanding (then checks off). */
  closeLearner: string[];
  /** Small replies once the talk is resolved. */
  afterDone: string[];
  /** The human checked off first. */
  humanChecked: string[];
  /** The human rang for the teacher. */
  humanCalled: string[];
  /** おたすけ隊 (Peer Helper Squad). */
  squad: {
    /** Nobody from the squad is free yet: the group rings the teacher as well. */
    callToo: string[];
    /** The group greets a real student who came to help, pointing to where it is stuck. */
    welcome: string[];
    /** The group lets a visiting real student go before it is solved (and carries on). */
    thanksBye: string[];
    /** A helper bot's first message to a group with a real student in it. */
    hello: string[];
    /** A helper bot says goodbye once the group gets it (then finishes the visit). */
    bye: string[];
  };
  /** Polite replies to the teacher. */
  teacher: {
    /** A stuck group (waiting for the teacher) answers "how is it going?". */
    stuck: string[];
    wait: string[];
    finish: string[];
    done: string[];
    praise: string[];
    encourage: string[];
    hint: string[];
    other: string[];
  };
}

export interface DemoContent {
  /** Packs for the three fixed demo questions, in `demoPlan` order. */
  questions: readonly [QuestionPack, QuestionPack, QuestionPack];
  /** Any question outside the demo plan. */
  fallback: QuestionPack;
  banks: Banks;
}
