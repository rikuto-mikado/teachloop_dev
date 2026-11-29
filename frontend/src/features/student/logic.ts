import type { MatchInfo, RecordRow, Role, StudentView } from '@/types/protocol';
import { studentCopy } from './copy';

export type StudentScreen = 'lobby' | 'choose' | 'wait' | 'match' | 'noMatch' | 'ended';

/** Which view to show — mirrors the prototype's renderState switch. */
export function studentScreen(view: StudentView, rechoosing: boolean): StudentScreen {
  switch (view.status) {
    case 'WAITING':
      return 'lobby';
    case 'ANSWERING':
      return view.myAnswer && !rechoosing ? 'wait' : 'choose';
    case 'MATCHED':
      return view.matchInfo ? 'match' : 'noMatch';
    case 'ENDED':
      return 'ended';
  }
}

export function stepFor(screen: StudentScreen): { current: 1 | 2 | 3 | 4; allDone: boolean } {
  switch (screen) {
    case 'lobby':
      return { current: 1, allDone: false };
    case 'choose':
      return { current: 2, allDone: false };
    case 'wait':
      return { current: 3, allDone: false };
    case 'match':
    case 'noMatch':
      return { current: 4, allDone: false };
    case 'ended':
      return { current: 4, allDone: true };
  }
}

/** Denominator of the answer progress bar: max(totalJoined, totalAnswered, 1). */
export function progressTotal(view: Pick<StudentView, 'totalJoined' | 'totalAnswered'>): number {
  return Math.max(view.totalJoined, view.totalAnswered, 1);
}

export type MatchTheme = 'teach' | 'learn' | 'share';

export function matchTheme(info: MatchInfo): MatchTheme {
  if (info.groupType === 'all_help') return 'learn';
  if (info.myRole === 'teach') return 'teach';
  if (info.myRole === 'learn') return 'learn';
  return 'share';
}

export function matchHeadline(info: MatchInfo): string {
  const c = studentCopy.match;
  if (info.groupType === 'all_help') return c.headlineAllHelp;
  if (info.myRole === 'teach') return c.headlineTeach;
  if (info.myRole === 'learn') return c.headlineLearn;
  return c.headlineShare;
}

/** Partner role label derived from partner role × my role (prototype renderMatchView). */
export function partnerRoleLabel(partnerRole: Role, myRole: Role): string {
  if (partnerRole === 'teach') return myRole === 'teach' ? 'いっしょに教える人' : '教えてくれる人';
  if (partnerRole === 'learn') return myRole === 'learn' ? 'いっしょに教わる人' : '教えてあげる人';
  return 'いっしょに確認する人';
}

/** Client-side name cleaning (UX only; the server is authoritative). */
export function cleanNameInput(raw: string): string {
  return raw
    .replace(/[\r\n\t]/g, ' ')
    .trim()
    .slice(0, 20)
    .trim();
}

/** One line describing who the student worked with in an archived round. */
export function recordLine(row: RecordRow): string {
  const c = studentCopy.record;
  if (row.groupType === 'all_help') return c.classWide;
  if (row.groupNo === null || row.partners.length === 0 || row.role === null) return c.alone;
  return `${studentCopy.match.group}${row.groupNo}・${c.with(row.partners)}${c.roleDone[row.role]}`;
}
