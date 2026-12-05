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
  squadSummary,
  pctOfAnswered,
  recheckOpenFor,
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

  it('keeps widths summing to 100% and percentages valid under late joins and removals', () => {
    // Mid-ANSWERING late joiners who have not answered yet (0 answered, 3 unanswered).
    const allUnanswered = barSegments({
      okNames: [],
      unsureNames: [],
      helpNames: [],
      unansweredNames: names(3),
      totalAnswered: 0,
    });
    expect(allUnanswered.map((s) => s.width)).toEqual([0, 0, 0, 100]);
    expect(allUnanswered.every((s) => Number.isFinite(s.width) && s.width >= 0)).toBe(true);

    // Late join during MATCHED: 2 answered (1 ok, 1 help) + 1 late unanswered.
    const lateMatched = barSegments({
      okNames: ['a'],
      unsureNames: [],
      helpNames: ['b'],
      unansweredNames: ['late'],
      totalAnswered: 2,
    });
    const totalWidth = lateMatched.reduce((sum, s) => sum + s.width, 0);
    expect(totalWidth).toBeCloseTo(100, 6);
    expect(lateMatched[0]?.text).toBe('わかった 50%');
    expect(lateMatched[2]?.text).toBe('教えて 50%');
    expect(lateMatched[3]?.text).toBe('未回答 1人');

    // Defensive: even if totalAnswered is stale/smaller than counts, widths sum to 100% and pct <= 100%.
    const skewed = barSegments({
      okNames: names(2),
      unsureNames: [],
      helpNames: [],
      unansweredNames: names(2),
      totalAnswered: 1,
    });
    expect(skewed.reduce((sum, s) => sum + s.width, 0)).toBeCloseTo(100, 6);
    expect(skewed[0]?.text).toBe('わかった 100%');
  });
});

describe('pctOfAnswered', () => {
  it('returns 0 for empty denominators or negative counts and never exceeds 100', () => {
    expect(pctOfAnswered(0, 0)).toBe(0);
    expect(pctOfAnswered(3, 0)).toBe(0);
    expect(pctOfAnswered(-1, 5)).toBe(0);
    expect(pctOfAnswered(5, 3)).toBe(100);
    expect(pctOfAnswered(1, 3)).toBe(33);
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
    checkedCount: 0,
    memberCount: 2,
    members: [
      {
        name: 'a',
        role: 'teach',
        checked: false,
        recheck: null,
        squad: 'off',
        visitingGroupNo: null,
      },
      {
        name: 'b',
        role: 'learn',
        checked: false,
        recheck: null,
        squad: 'off',
        visitingGroupNo: null,
      },
    ],
    messageCount: 0,
    helpCalledAt: null,
    peerHelp: null,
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
          checkedCount: 2,
          memberCount: 2,
          members: [
            {
              name: 'a',
              role: 'teach',
              checked: true,
              recheck: 'ok',
              squad: 'off',
              visitingGroupNo: null,
            },
            {
              name: 'b',
              role: 'learn',
              checked: true,
              recheck: null,
              squad: 'off',
              visitingGroupNo: null,
            },
          ],
        }),
        group(2),
      ]),
    ).toEqual({ asked: 2, answered: 1 });
  });

  it('opens もう一回チェック only after the whole group is done (class-wide: one by one)', () => {
    const waiting = group(1, {
      checkedCount: 1,
      members: [
        {
          name: 'a',
          role: 'teach',
          checked: true,
          recheck: null,
          squad: 'off',
          visitingGroupNo: null,
        },
        {
          name: 'b',
          role: 'learn',
          checked: false,
          recheck: null,
          squad: 'off',
          visitingGroupNo: null,
        },
      ],
    });
    const classWide = group(2, {
      groupType: 'all_help',
      checkedCount: 2,
      memberCount: 3,
      members: [
        {
          name: 'c',
          role: 'learn',
          checked: true,
          recheck: 'unsure',
          squad: 'off',
          visitingGroupNo: null,
        },
        {
          name: 'd',
          role: 'learn',
          checked: true,
          recheck: null,
          squad: 'off',
          visitingGroupNo: null,
        },
        {
          name: 'e',
          role: 'learn',
          checked: false,
          recheck: null,
          squad: 'off',
          visitingGroupNo: null,
        },
      ],
    });
    expect(recheckOpenFor(waiting, { checked: true })).toBe(false);
    expect(recheckOpenFor(classWide, { checked: true })).toBe(true);
    expect(recheckOpenFor(classWide, { checked: false })).toBe(false);
    expect(recheckProgress([waiting, classWide])).toEqual({ asked: 2, answered: 1 });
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

describe('squadSummary (おたすけ隊 at a glance)', () => {
  const member = (name: string, over: Partial<GroupView['members'][number]> = {}) => ({
    name,
    role: 'teach' as const,
    checked: false,
    recheck: null,
    squad: 'off' as const,
    visitingGroupNo: null,
    ...over,
  });
  const group = (groupNo: number, over: Partial<GroupView> = {}): GroupView => ({
    groupNo,
    groupType: 'teach_pair',
    done: false,
    checkedCount: 0,
    memberCount: 2,
    members: [member(`a${groupNo}`), member(`b${groupNo}`)],
    messageCount: 0,
    helpCalledAt: null,
    peerHelp: null,
    ...over,
  });

  it('derives standby, visits (with the home group) and open requests, oldest first', () => {
    const groups = [
      group(1, {
        done: true,
        members: [
          member('はな', { squad: 'helping', visitingGroupNo: 3 }),
          member('そら', { squad: 'standby' }),
        ],
      }),
      group(2, { done: true, members: [member('りく', { squad: 'offered' }), member('b2')] }),
      group(3, {
        peerHelp: { status: 'helping', requestedAt: 5, helperName: 'はな', since: 8 },
      }),
      group(4, {
        peerHelp: { status: 'waiting', requestedAt: 9, helperName: null, since: null },
      }),
      group(5, {
        peerHelp: { status: 'searching', requestedAt: 7, helperName: null, since: null },
      }),
    ];
    const s = squadSummary(groups);
    expect(s.standby).toEqual([
      { name: 'そら', homeGroupNo: 1, offered: false },
      { name: 'りく', homeGroupNo: 2, offered: true },
    ]);
    expect(s.helping).toHaveLength(1);
    expect(s.helping[0]).toMatchObject({ helperName: 'はな', homeGroupNo: 1, since: 8 });
    expect(s.helping[0]?.group.groupNo).toBe(3);
    // The helper is never counted as a member of the visited group (overlay model).
    expect(s.helping[0]?.group.members.map((m) => m.name)).toEqual(['a3', 'b3']);
    expect(s.requests.map((r) => [r.group.groupNo, r.status])).toEqual([
      [5, 'searching'],
      [4, 'waiting'],
    ]);
  });

  it('is empty when nobody takes part', () => {
    expect(squadSummary([group(1), group(2)])).toEqual({ standby: [], helping: [], requests: [] });
  });
});
