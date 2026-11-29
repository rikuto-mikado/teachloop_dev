import { describe, expect, it } from 'vitest';
import {
  averageOkRate,
  barSegments,
  cleanTitleInput,
  doneCell,
  formatRoomCode,
  pctOfAnswered,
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
    });
    expect(
      averageOkRate({
        totalJoined: 3,
        roundCount: 2,
        rounds: [round(1, 2), round(2, 2)],
        students: [],
      }),
    ).toBe('75%');
    expect(averageOkRate({ totalJoined: 0, roundCount: 0, rounds: [], students: [] })).toBe('-');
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
      }),
    ).toBe('1 / 2');
    expect(formatRoomCode('048213')).toBe('048 213');
    expect(pctOfAnswered(1, 3)).toBe(33);
  });
});
