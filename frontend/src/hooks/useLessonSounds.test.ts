import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { sound } from '@/lib/sound';
import { useLessonSounds, type LessonMoment } from './useLessonSounds';

const base: LessonMoment = {
  status: 'WAITING',
  round: 1,
  groupsKey: '',
  doneCount: 0,
  lastOtherMessage: 0,
};

describe('useLessonSounds', () => {
  const play = vi.spyOn(sound, 'play').mockImplementation(() => undefined);
  beforeEach(() => play.mockClear());

  const run = (...moments: LessonMoment[]) => {
    const { rerender } = renderHook(
      (m: LessonMoment) => {
        useLessonSounds(m);
      },
      { initialProps: moments[0] ?? base },
    );
    for (const m of moments.slice(1)) rerender(m);
    return play.mock.calls.map(([cue]) => cue);
  };

  it('is silent on the first state after a (re)load', () => {
    expect(run({ ...base, status: 'MATCHED', groupsKey: '1:a' })).toEqual([]);
  });

  it('plays the cue for each lesson transition', () => {
    const answering = { ...base, status: 'ANSWERING' as const };
    const matched = { ...answering, status: 'MATCHED' as const, groupsKey: '1:a' };
    expect(
      run(
        base,
        answering,
        matched,
        { ...matched, groupsKey: '1:b' }, // rematch
        { ...matched, groupsKey: '1:b', doneCount: 1 },
        { ...matched, groupsKey: '1:b', doneCount: 1, lastOtherMessage: 4 },
        { ...answering, round: 2 },
        { ...answering, round: 2, status: 'ENDED' as const },
      ),
    ).toEqual(['question', 'match', 'match', 'done', 'message', 'question', 'finish']);
  });

  it('does not repeat for unchanged states', () => {
    const matched = { ...base, status: 'MATCHED' as const, groupsKey: '1:a' };
    expect(run(base, matched, { ...matched }, { ...matched })).toEqual(['match']);
  });
});
