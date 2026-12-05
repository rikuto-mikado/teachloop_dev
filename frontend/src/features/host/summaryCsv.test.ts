import { describe, expect, it } from 'vitest';
import { csvCell, summaryCsv } from './summaryCsv';

describe('summary CSV', () => {
  it('quotes cells and neutralizes spreadsheet formulas', () => {
    expect(csvCell('はな')).toBe('"はな"');
    expect(csvCell('say "hi"')).toBe('"say ""hi"""');
    expect(csvCell('=HYPERLINK("x")')).toBe('"\'=HYPERLINK(""x"")"');
    expect(csvCell('-1+1')).toBe('"\'-1+1"');
    expect(csvCell('@cmd')).toBe('"\'@cmd"');
    expect(csvCell(-3)).toBe('"-3"');
  });

  it('writes rounds and a row per student, Excel-ready', () => {
    const csv = summaryCsv(
      {
        totalJoined: 2,
        roundCount: 2,
        rounds: [
          {
            round: 1,
            title: '一次関数',
            answered: 2,
            ok: 1,
            unsure: 0,
            help: 1,
            groupCount: 1,
            doneCount: 1,
            rechecked: 0,
            couldImprove: 0,
            improved: 0,
          },
          {
            round: 2,
            title: '二次関数',
            answered: 1,
            ok: 0,
            unsure: 1,
            help: 0,
            groupCount: 0,
            doneCount: 0,
            rechecked: 0,
            couldImprove: 0,
            improved: 0,
          },
        ],
        students: [
          { name: 'はな', choices: ['ok', 'unsure'], rechecks: [null, null] },
          { name: 'そら', choices: ['help', null], rechecks: [null, null] },
        ],
        openRecheck: null,
      },
      { roomCode: '048213', date: '2026-11-29' },
    );
    expect(csv.startsWith('﻿')).toBe(true);
    const lines = csv.slice(1).split('\r\n');
    expect(lines).toContain('"部屋番号","048213"');
    expect(lines).toContain('"一次関数","2","1","0","1","50%","1 / 1"');
    expect(lines).toContain('"二次関数","1","0","1","0","0%","-"');
    expect(lines).toContain('"名前","一次関数","二次関数"');
    expect(lines).toContain('"はな","わかった","だいたいOK"');
    expect(lines).toContain('"そら","教えて","-"');
  });

  it('adds もう一回チェック columns only when it was used', () => {
    const csv = summaryCsv(
      {
        totalJoined: 2,
        roundCount: 1,
        rounds: [
          {
            round: 1,
            title: '一次関数',
            answered: 2,
            ok: 1,
            unsure: 0,
            help: 1,
            groupCount: 1,
            doneCount: 1,
            rechecked: 2,
            couldImprove: 1,
            improved: 1,
          },
        ],
        students: [
          { name: 'はな', choices: ['ok'], rechecks: ['ok'] },
          { name: 'そら', choices: ['help'], rechecks: ['ok'] },
        ],
        openRecheck: null,
      },
      { roomCode: '048213', date: '2026-11-29' },
    );
    const lines = csv.slice(1).split('\r\n');
    expect(lines).toContain('"一次関数","2","1","0","1","50%","1 / 1","2","1 / 1"');
    expect(lines).toContain('"そら","教えて→わかった"');
  });

  it('handles late joiners, unanswered students, and removed students cleanly', () => {
    const csv = summaryCsv(
      {
        totalJoined: 4,
        roundCount: 2,
        rounds: [
          {
            round: 1,
            title: '第1問',
            answered: 2,
            ok: 1,
            unsure: 0,
            help: 1,
            groupCount: 1,
            doneCount: 1,
            rechecked: 0,
            couldImprove: 0,
            improved: 0,
          },
          {
            round: 2,
            title: '第2問',
            answered: 2,
            ok: 2,
            unsure: 0,
            help: 0,
            groupCount: 1,
            doneCount: 0,
            rechecked: 0,
            couldImprove: 0,
            improved: 0,
          },
        ],
        students: [
          { name: 'はな', choices: ['ok', 'ok'], rechecks: [null, null] },
          // Joined mid-ANSWERING and never answered either round.
          { name: '未回答くん', choices: [null, null], rechecks: [null, null] },
          // Joined mid-MATCHED in round 1, answered in round 2.
          { name: '遅刻さん', choices: [null, 'ok'], rechecks: [null, null] },
          // Answered round 1, removed before round 2.
          { name: '途中退出', choices: ['help', null], rechecks: [null, null] },
        ],
        openRecheck: null,
      },
      { roomCode: '048213', date: '2026-12-02' },
    );
    const lines = csv.slice(1).split('\r\n');
    expect(lines).toContain('"参加人数","4"');
    expect(lines).toContain('"第1問","2","1","0","1","50%","1 / 1"');
    expect(lines).toContain('"第2問","2","2","0","0","100%","0 / 1"');
    expect(lines).toContain('"未回答くん","-","-"');
    expect(lines).toContain('"遅刻さん","-","わかった"');
    expect(lines).toContain('"途中退出","教えて","-"');
  });
});
