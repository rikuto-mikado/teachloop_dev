/** When simulated students act. Pure numbers, shared by the bots and their tests. */

/**
 * Every third group (1, 4, 7, …) rings for the teacher once, so every demo shows 先生をよぶ
 * and, with ~12 groups in a 30-student class, a short queue behind the +N pill.
 */
export function demoGroupCalls(groupNo: number): boolean {
  return groupNo % 3 === 1;
}

/**
 * おたすけ隊: groups 3, 7, 11, … ask a classmate who has finished to come over. Group 7 (and
 * every twelfth after it) is also a 先生をよぶ group: it rings the teacher too when no helper
 * is free yet, so the teacher's queue shows a call with a helper already on the way.
 */
export function demoGroupAsksSquad(groupNo: number): boolean {
  return groupNo % 4 === 3;
}

/**
 * About this many bots whose group is done join おたすけ隊 standby (decided per bot and
 * round, so it is the same after a reconnect).
 */
export const SQUAD_JOIN_SHARE = 0.55;

/** How long a finished bot pauses before joining standby (ms); `roll` ∈ [0, 1). */
export function squadJoinDelay(roll: number): number {
  return Math.round(3000 + roll * 5000);
}

/**
 * How an offered bot answers. A bot whose offer is for a group with a real student in it
 * goes at once. While a real student waits on standby, bots pass on a request (at most
 * `SQUAD_DEFERRALS` times per request) so the offer can reach that student. Otherwise most
 * bots go after a beat, and now and then one passes (at most once per request), so the
 * teacher sees the request move on to the next helper.
 */
export const SQUAD_DEFERRALS = 2;
export const SQUAD_PASS_SHARE = 0.25;

export function squadOfferAnswer(o: {
  humanInGroup: boolean;
  humanStandby: boolean;
  deferred: number;
  passed: number;
  roll: number;
}): { accept: boolean; delay: number; reason: 'student' | 'defer' | 'pass' | 'go' } {
  if (o.humanInGroup)
    return { accept: true, delay: Math.round(1200 + o.roll * 1000), reason: 'student' };
  if (o.humanStandby && o.deferred < SQUAD_DEFERRALS) {
    return { accept: false, delay: Math.round(1800 + o.roll * 1200), reason: 'defer' };
  }
  if (o.passed < 1 && o.roll < SQUAD_PASS_SHARE) {
    return { accept: false, delay: Math.round(2500 + o.roll * 6000), reason: 'pass' };
  }
  return { accept: true, delay: Math.round(2000 + o.roll * 2000), reason: 'go' };
}

/**
 * A group that asked おたすけ隊 waits this long before working it out itself (taking the
 * request back). Never while an offer is out or a helper is with them: then it waits on.
 */
export const SQUAD_PATIENCE_MS = 75_000;
/** A group that asked both: it rings the teacher if no helper came within this time. */
export const SQUAD_CALL_TOO_MS = 12_000;
/** A real student helping a bot group: the group lets them go after this long in silence. */
export const HELPER_IDLE_MS = 60_000;
/** A helper bot never stays longer than this (the group normally finishes well before). */
export const HELPER_VISIT_MAX_MS = 75_000;

/**
 * A stuck group waits this long for the teacher (who may be busy showing something else)
 * before it works the problem out itself and cancels the call.
 */
export const CALL_PATIENCE_MS = 70_000;

/**
 * When a bot taps 教え合い完了 (ms after its group was formed). It is unanimous, so every
 * bot taps on its own: the group's first bot (the leader) right after the talk, the others
 * clearly later, so the teacher sees "1/2" before the group turns done. `talked` = when the
 * talk ends (0 without chat); `roll` ∈ [0, 1).
 */
export function demoCheckAt(talked: number, leader: boolean, roll: number): number {
  // Leader: 3.5–7 s after the talk (14–24 s without chat). Followers: 9.5–17.5 s after the
  // talk (28–40 s without chat), so always ≥ 2.5 s after the leader.
  const start = talked > 0 ? talked + 3500 : 14_000;
  if (leader) return Math.round(start + roll * (talked > 0 ? 3500 : 10_000));
  return Math.round(start + (talked > 0 ? 6000 : 14_000) + roll * (talked > 0 ? 8000 : 12_000));
}

/** The class-wide group (all with the teacher): everyone checks off on their own time. */
export function demoClassWideCheckAt(roll: number): number {
  return Math.round(16_000 + roll * 30_000);
}

/** A reply's "typing" time: reading + typing grows with length, capped so nobody waits. */
export function replyDelay(text: string, roll: number): number {
  return Math.round(Math.min(5200, 1600 + text.length * 55) + roll * 900);
}
