import { describe, expect, it } from 'vitest';
import type { MatchInfo, StudentView } from '@/types/protocol';
import {
  cleanNameInput,
  matchHeadline,
  matchTheme,
  partnerRoleLabel,
  progressTotal,
  recordLine,
  stepFor,
  studentScreen,
} from './logic';

const base: StudentView = {
  roomCode: '123456',
  round: 1,
  status: 'WAITING',
  title: '第1問',
  isLocked: false,
  chatEnabled: false,
  soundEnabled: true,
  recheckEnabled: false,
  isRegistered: true,
  myName: 'はな',
  totalJoined: 3,
  totalAnswered: 0,
  myAnswer: null,
  myRecheck: null,
  finalRecheck: null,
  matchInfo: null,
  timer: null,
  record: null,
};

const info = (over: Partial<MatchInfo>): MatchInfo => ({
  groupNo: 1,
  groupType: 'teach_pair',
  myRole: 'teach',
  done: false,
  partners: [],
  chat: null,
  helpCalledAt: null,
  helpOrder: null,
  ...over,
});

describe('studentScreen', () => {
  it('follows the prototype view switch', () => {
    expect(studentScreen(base, false)).toBe('lobby');
    expect(studentScreen({ ...base, status: 'ANSWERING' }, false)).toBe('choose');
    expect(studentScreen({ ...base, status: 'ANSWERING', myAnswer: 'ok' }, false)).toBe('wait');
    expect(studentScreen({ ...base, status: 'ANSWERING', myAnswer: 'ok' }, true)).toBe('choose');
    expect(studentScreen({ ...base, status: 'MATCHED' }, false)).toBe('noMatch');
    expect(studentScreen({ ...base, status: 'MATCHED', matchInfo: info({}) }, false)).toBe('match');
    expect(studentScreen({ ...base, status: 'ENDED' }, false)).toBe('ended');
  });

  it('maps screens onto the 4-step bar', () => {
    expect(stepFor('lobby')).toEqual({ current: 1, allDone: false });
    expect(stepFor('wait')).toEqual({ current: 3, allDone: false });
    expect(stepFor('ended')).toEqual({ current: 4, allDone: true });
  });
});

describe('match copy', () => {
  it('derives headline and theme', () => {
    expect(matchHeadline(info({ groupType: 'all_help', myRole: 'learn' }))).toBe(
      'みんなで先生と一緒に確認しよう！',
    );
    expect(matchTheme(info({ groupType: 'all_help', myRole: 'learn' }))).toBe('learn');
    expect(matchHeadline(info({ myRole: 'teach' }))).toBe('教えてあげよう！');
    expect(matchHeadline(info({ myRole: 'learn' }))).toBe('教えてもらおう！');
    expect(matchHeadline(info({ groupType: 'share', myRole: 'share' }))).toBe(
      '解き方を確認し合おう！',
    );
    expect(matchTheme(info({ groupType: 'share', myRole: 'share' }))).toBe('share');
  });

  it('labels partners relative to my role', () => {
    expect(partnerRoleLabel('teach', 'learn')).toBe('教えてくれる人');
    expect(partnerRoleLabel('teach', 'teach')).toBe('いっしょに教える人');
    expect(partnerRoleLabel('learn', 'teach')).toBe('教えてあげる人');
    expect(partnerRoleLabel('learn', 'learn')).toBe('いっしょに教わる人');
    expect(partnerRoleLabel('share', 'share')).toBe('いっしょに確認する人');
  });
});

describe('helpers', () => {
  it('uses max(totalJoined, totalAnswered, 1) as progress total', () => {
    expect(progressTotal({ totalJoined: 0, totalAnswered: 0 })).toBe(1);
    expect(progressTotal({ totalJoined: 3, totalAnswered: 5 })).toBe(5);
  });

  it('cleans names like the prototype', () => {
    expect(cleanNameInput('  12\t佐藤はな \n')).toBe('12 佐藤はな');
    expect(cleanNameInput('あ'.repeat(30))).toHaveLength(20);
  });
});

describe('recordLine', () => {
  const row = {
    round: 1,
    title: '一次関数',
    choice: 'ok' as const,
    groupNo: 3,
    groupType: 'teach_pair' as const,
    role: 'teach' as const,
    partners: ['あおい', 'はると'],
    recheck: null,
  };
  it('describes who the student worked with', () => {
    expect(recordLine(row)).toBe('グループ3・あおいさん・はるとさんと教えた');
    expect(recordLine({ ...row, role: 'learn', partners: ['れん'] })).toBe(
      'グループ3・れんさんと教わった',
    );
  });
  it('covers class-wide help and unmatched rounds', () => {
    expect(recordLine({ ...row, groupType: 'all_help', role: 'learn' })).toBe(
      'みんなで先生と確認した',
    );
    expect(recordLine({ ...row, groupNo: null, groupType: null, role: null, partners: [] })).toBe(
      'ペアなし',
    );
  });
});
