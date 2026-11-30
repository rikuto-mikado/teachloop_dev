import { describe, expect, it } from 'vitest';
import type { GroupView } from '@/types/protocol';
import {
  averageOkRate,
  barSegments,
  cleanTitleInput,
  doneCell,
  formatRoomCode,
  groupLabel,
  nextReadiness,
  openCalls,
  pctOfAnswered,
  recheckProgress,
} from './logic';

const names = (n: number) => Array.from({ length: n }, (_, i) => `n${i}`);

describe('barSegments', () => {
  it('uses answered+unanswered for width and answered for percent', () => {
    const segs = barSegments({
      okNames: names(6),
      unsureNames: names(2),
      helpNames: names(2),
      unansweredNames: names(10),
      totalAnswered: 10,
    });
    const [ok, unsure, help, none] = segs;
    expect(ok?.width).toBe(30);
    expect(ok?.text).toBe('わかった 60%');
    expect(unsure?.width).toBe(10);
    expect(unsure?.text).toBe('20%'); // 5 % ≤ width < 12 %
    expect(help?.text).toBe('20%');
    expect(none?.text).toBe('未回答 10人');
  });

  it('hides text on very narrow segments and handles empty rooms', () => {
    const segs = barSegments({
      okNames: names(1),
      unsureNames: [],
      helpNames: [],
      unansweredNames: names(30),
      totalAnswered: 1,
    });
    expect(segs[0]?.text).toBe('');
    const empty = barSegments({
      okNames: [],
      unsureNames: [],
      helpNames: [],
      unansweredNames: [],
      totalAnswered: 0,
    });
    expect(empty.every((s) => s.width === 0 && s.text === '')).toBe(true);
  });
});

describe('cleanTitleInput', () => {
  it('treats whitespace and invisible characters as empty, like the server', () => {
    expect(cleanTitleInput('   ')).toBe('');
    expect(cleanTitleInput('\u200b\u200b')).toBe('');
    expect(cleanTitleInput('\n')).toBe('');
  });

  it('normalizes and trims real titles', () => {
    expect(cleanTitleInput('  一次関数\tグラフ ')).toBe('一次関数 グラフ');
    expect(cleanTitleInput('第１問')).toBe('第1問');
    expect(cleanTitleInput('あ'.repeat(50))).toHaveLength(40);
  });
});

describe('summary helpers', () => {
  it('computes the average ok rate across rounds', () => {
    const round = (ok: number, answered: number) => ({
      round: 1,
      title: 't',
      answered,
      ok,
      unsure: answered - ok,
      help: 0,
      groupCount: 0,
      doneCount: 0,
      rechecked: 0,
      couldImprove: 0,
      improved: 0,
    });
    expect(
      averageOkRate({
        totalJoined: 3,
        roundCount: 2,
        rounds: [round(1, 2), round(2, 2)],
        students: [],
        openRecheck: null,
      }),
    ).toBe('75%');
    expect(
      averageOkRate({ totalJoined: 0, roundCount: 0, rounds: [], students: [], openRecheck: null }),
    ).toBe('-');
  });

  it('formats done cells and codes', () => {
    expect(
      doneCell({
        round: 1,
        title: '',
        answered: 1,
        ok: 1,
        unsure: 0,
        help: 0,
        groupCount: 0,
        doneCount: 0,
        rechecked: 0,
        couldImprove: 0,
        improved: 0,
      }),
    ).toBe('-');
    expect(
      doneCell({
        round: 1,
        title: '',
        answered: 4,
        ok: 2,
        unsure: 0,
        help: 2,
        groupCount: 2,
        doneCount: 1,
        rechecked: 0,
        couldImprove: 0,
        improved: 0,
      }),
    ).toBe('1 / 2');
    expect(formatRoomCode('048213')).toBe('048 213');
    expect(pctOfAnswered(1, 3)).toBe(33);
  });
});

describe('先生をよぶ & もう一回チェック helpers', () => {
  const group = (groupNo: number, over: Partial<GroupView> = {}): GroupView => ({
    groupNo,
    groupType: 'teach_pair',
    done: false,
    members: [
      { name: 'a', role: 'teach', recheck: null },
      { name: 'b', role: 'learn', recheck: null },
    ],
    messageCount: 0,
    helpCalledAt: null,
    ...over,
  });

  it('lists open calls oldest first', () => {
    const calls = openCalls([
      group(1, { helpCalledAt: 300 }),
      group(2),
      group(3, { helpCalledAt: 100 }),
    ]);
    expect(calls.map((g) => g.groupNo)).toEqual([3, 1]);
    expect(groupLabel(group(4, { groupType: 'all_help' }))).toBe('全員で先生と確認');
  });

  it('counts もう一回チェック among finished groups only', () => {
    expect(
      recheckProgress([
        group(1, {
          done: true,
          members: [
            { name: 'a', role: 'teach', recheck: 'ok' },
            { name: 'b', role: 'learn', recheck: null },
          ],
        }),
        group(2),
      ]),
    ).toEqual({ asked: 2, answered: 1 });
  });
});

describe('nextReadiness', () => {
  it('lights the next step only when the class looks ready', () => {
    expect(nextReadiness(0, 0, false)).toBeNull();
    expect(nextReadiness(3, 5, false)).toBeNull();
    expect(nextReadiness(4, 5, false)).toBe('most');
    expect(nextReadiness(1, 2, false)).toBeNull();
    expect(nextReadiness(1, 2, true)).toBe('time');
    expect(nextReadiness(2, 2, true)).toBe('all');
  });
});
