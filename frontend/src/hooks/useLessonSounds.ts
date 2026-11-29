import { useEffect, useRef } from 'react';
import { sound, type Cue } from '@/lib/sound';
import type { Status } from '@/types/protocol';

export interface LessonMoment {
  status: Status;
  round: number;
  /** Changes whenever new groups are formed (incl. a rematch). '' when none. */
  groupsKey: string;
  /** A count that only ever grows within a phase (e.g. finished groups). */
  doneCount: number;
  /** Newest chat message id written by someone else (0 = none). */
  lastOtherMessage: number;
  /** Newest open 先生をよぶ call (epoch ms; 0 = none). Teacher's screen only. */
  latestCall?: number;
}

/**
 * Plays the lesson's sound cues on *transitions* only — never on the first state after
 * a (re)load or reconnect, so reopening a page is silent.
 */
export function useLessonSounds(moment: LessonMoment | null): void {
  const previous = useRef<LessonMoment | null>(null);

  useEffect(() => {
    if (!moment) return;
    const before = previous.current;
    previous.current = moment;
    if (!before) return;

    let cue: Cue | null = null;
    if (moment.status === 'ENDED' && before.status !== 'ENDED') cue = 'finish';
    else if (
      moment.status === 'ANSWERING' &&
      (before.status !== 'ANSWERING' || before.round !== moment.round)
    )
      cue = 'question';
    else if (
      moment.status === 'MATCHED' &&
      moment.groupsKey &&
      moment.groupsKey !== before.groupsKey
    )
      cue = 'match';
    else if (moment.status === 'MATCHED' && (moment.latestCall ?? 0) > (before.latestCall ?? 0))
      cue = 'call';
    else if (moment.status === 'MATCHED' && moment.doneCount > before.doneCount) cue = 'done';
    else if (moment.lastOtherMessage > before.lastOtherMessage && before.lastOtherMessage >= 0)
      cue = 'message';
    if (cue) sound.play(cue);
  }, [moment]);
}
