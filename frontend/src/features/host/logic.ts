import {
  TITLE_MAX_LEN,
  type GroupMemberView,
  type GroupView,
  type RoundSummary,
  type SessionSummary,
  type TeacherView,
} from '@/types/protocol';
import { hostCopy } from './copy';
import { people } from '@/lib/commonCopy';

export interface BarSegment {
  key: 'ok' | 'unsure' | 'help' | 'none';
  count: number;
  /** Share of (answered + unanswered), in percent — drives the width. */
  width: number;
  /** Text inside the segment (empty when too narrow). */
  text: string;
  /** Shorter text for narrow screens (percentage only). */
  short: string;
}

/** Share of answered (rounded %, clamped to 0..100), 0 when nobody answered. */
export function pctOfAnswered(n: number, answered: number): number {
  if (answered <= 0 || n <= 0) return 0;
  return Math.min(100, Math.round((n / answered) * 100));
}

/**
 * Port of the prototype's renderStats bar: widths are share of (answered + unanswered),
 * percentages are share of answered; label + % at ≥ 12 % width, % only at ≥ 5 %.
 */
export function barSegments(
  view: Pick<
    TeacherView,
    'okNames' | 'unsureNames' | 'helpNames' | 'unansweredNames' | 'totalAnswered'
  >,
): BarSegment[] {
  const okCount = view.okNames.length;
  const unsureCount = view.unsureNames.length;
  const helpCount = view.helpNames.length;
  const countsTotal = okCount + unsureCount + helpCount;
  const answered = Math.max(view.totalAnswered, countsTotal);
  const none = view.unansweredNames.length;
  const barTotal = countsTotal + none;
  const widthOf = (n: number) => (barTotal > 0 ? (n / barTotal) * 100 : 0);
  const s = hostCopy.stats;

  const answeredSegs = (
    [
      ['ok', okCount, s.segOk],
      ['unsure', unsureCount, s.segUnsure],
      ['help', helpCount, s.segHelp],
    ] as const
  ).map(([key, count, label]): BarSegment => {
    const width = widthOf(count);
    const pct = pctOfAnswered(count, answered);
    const text = width >= 12 ? `${label} ${pct}%` : width >= 5 ? `${pct}%` : '';
    return { key, count, width, text, short: width >= 9 ? `${pct}%` : '' };
  });

  const noneWidth = widthOf(none);
  return [
    ...answeredSegs,
    {
      key: 'none',
      count: none,
      width: noneWidth,
      text: noneWidth >= 12 ? s.segNone(none) : '',
      short: noneWidth >= 16 ? people(none) : '',
    },
  ];
}

/** Σok ÷ Σanswered, as a display string ('-' when nothing was answered). */
export function averageOkRate(summary: SessionSummary): string {
  let ok = 0;
  let answered = 0;
  for (const r of summary.rounds) {
    ok += r.ok;
    answered += r.answered;
  }
  return answered > 0 ? `${pctOfAnswered(ok, answered)}%` : '-';
}

export function doneCell(round: RoundSummary): string {
  return round.groupCount > 0 ? `${round.doneCount} / ${round.groupCount}` : '-';
}

// eslint-disable-next-line no-control-regex -- stripping control characters is the point
const INVISIBLE = /[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff]/g;

/** Mirror of the server's clean_title (NFKC, controls stripped, trimmed, ≤ 40 chars). */
export function cleanTitleInput(raw: string): string {
  return raw
    .normalize('NFKC')
    .replace(/[\r\n\t]/g, ' ')
    .replace(INVISIBLE, '')
    .trim()
    .slice(0, TITLE_MAX_LEN)
    .trim();
}

export function formatRoomCode(code: string): string {
  return code.length === 6 ? `${code.slice(0, 3)} ${code.slice(3)}` : code;
}

/** Open 先生をよぶ calls, oldest first (the order the teacher should walk to them). */
export function openCalls(groups: GroupView[]): GroupView[] {
  return groups
    .filter((g) => g.helpCalledAt !== null)
    .sort((a, b) => (a.helpCalledAt ?? 0) - (b.helpCalledAt ?? 0));
}

/** おたすけ隊 at a glance, derived from the groups (the server sends no separate list). */
export interface SquadSummary {
  /** On standby (incl. one being asked right now), with their home group. */
  standby: { name: string; homeGroupNo: number; offered: boolean }[];
  /** Visits under way: the visited group and who is there (still a member of `homeGroupNo`). */
  helping: {
    group: GroupView;
    helperName: string;
    homeGroupNo: number | null;
    since: number | null;
  }[];
  /** Groups that asked and are still waiting for a helper, oldest first. */
  requests: { group: GroupView; status: 'searching' | 'waiting'; requestedAt: number }[];
}

export function squadSummary(groups: GroupView[]): SquadSummary {
  const standby: SquadSummary['standby'] = [];
  const homes = new Map<number, number>();
  for (const group of groups) {
    for (const member of group.members) {
      if (member.squad === 'standby' || member.squad === 'offered')
        standby.push({
          name: member.name,
          homeGroupNo: group.groupNo,
          offered: member.squad === 'offered',
        });
      if (member.visitingGroupNo !== null) homes.set(member.visitingGroupNo, group.groupNo);
    }
  }
  const helping: SquadSummary['helping'] = [];
  const requests: SquadSummary['requests'] = [];
  for (const group of groups) {
    const peer = group.peerHelp;
    if (!peer) continue;
    if (peer.status === 'helping')
      helping.push({
        group,
        helperName: peer.helperName ?? '',
        homeGroupNo: homes.get(group.groupNo) ?? null,
        since: peer.since,
      });
    else requests.push({ group, status: peer.status, requestedAt: peer.requestedAt });
  }
  requests.sort((x, y) => x.requestedAt - y.requestedAt);
  return { standby, helping, requests };
}

export function groupLabel(group: Pick<GroupView, 'groupNo' | 'groupType'>): string {
  return group.groupType === 'all_help'
    ? hostCopy.groups.allHelp
    : hostCopy.groups.group(group.groupNo);
}

/** DOM id of a group card (the call bar scrolls to it). */
export const groupCardId = (groupNo: number) => `group-card-${groupNo}`;

/**
 * もう一回チェック is open for this member: they checked off and their group is done (in the
 * class-wide group, their own check-off is enough). Mirrors the server's `Room.recheck_open`.
 */
export function recheckOpenFor(
  group: Pick<GroupView, 'done' | 'groupType'>,
  member: Pick<GroupMemberView, 'checked'>,
): boolean {
  return member.checked && (group.done || group.groupType === 'all_help');
}

/** もう一回チェック while MATCHED: members it is open for, and how many answered it. */
export function recheckProgress(groups: GroupView[]): { asked: number; answered: number } {
  let asked = 0;
  let answered = 0;
  for (const group of groups) {
    for (const member of group.members) {
      if (!recheckOpenFor(group, member)) continue;
      asked += 1;
      if (member.recheck !== null) answered += 1;
    }
  }
  return { asked, answered };
}

export interface RecheckTotals {
  /** Answers to もう一回チェック in the session. */
  answered: number;
  /** …of students whose first answer was not "ok". */
  couldImprove: number;
  /** …of those, how many moved up. */
  improved: number;
}

export function recheckTotals(summary: SessionSummary): RecheckTotals {
  const totals: RecheckTotals = { answered: 0, couldImprove: 0, improved: 0 };
  for (const r of summary.rounds) {
    totals.answered += r.rechecked;
    totals.couldImprove += r.couldImprove;
    totals.improved += r.improved;
  }
  return totals;
}

/** Why the class looks ready for the next question (the CTA lights up), or null. */
export type Readiness = 'all' | 'time' | 'most' | null;

/** All groups done; time is up; or at least 80 % of the groups are done. */
export function nextReadiness(done: number, total: number, timeUp: boolean): Readiness {
  if (total === 0) return null;
  if (done >= total) return 'all';
  if (timeUp) return 'time';
  if (done / total >= 0.8) return 'most';
  return null;
}
