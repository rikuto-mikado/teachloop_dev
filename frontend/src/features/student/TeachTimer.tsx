import { Glyph } from '@/components/icons/Glyph';
import { sound } from '@/lib/sound';
import { useEffect, useRef } from 'react';
import { cn } from '@/lib/cn';
import { formatClock, useCountdown } from '@/lib/countdown';
import type { TimerView } from '@/types/protocol';
import { studentCopy } from './copy';

/** The teaching countdown on a student's phone (same second as the teacher's screen). */
export function TeachTimer({
  timer,
  clockOffset,
  className,
}: {
  timer: TimerView;
  clockOffset: number;
  className?: string;
}) {
  const c = studentCopy.timer;
  const countdown = useCountdown(timer, clockOffset);
  const expired = countdown?.expired ?? false;

  // A short buzz when time runs out (only on the transition, not when opening late).
  const wasRunning = useRef(false);
  useEffect(() => {
    if (!expired) {
      wasRunning.current = true;
      return;
    }
    if (!wasRunning.current) return;
    wasRunning.current = false;
    sound.play('timeUp');
    try {
      if ('vibrate' in navigator) navigator.vibrate([120, 80, 120]);
    } catch {
      /* unsupported */
    }
  }, [expired]);

  if (!countdown) return null;
  const clock = formatClock(countdown.remainingMs);
  const warn = !expired && countdown.remainingMs <= 30_000;

  return (
    <div
      role="timer"
      aria-label={c.aria(clock)}
      className={cn(
        'mt-4 overflow-hidden rounded-lg ring-2 ring-inset',
        className,
        expired
          ? 'bg-help-soft ring-help'
          : warn
            ? 'bg-help-soft/60 ring-help/40'
            : 'bg-brand-soft/70 ring-brand/20',
      )}
    >
      <div className="flex items-center justify-center gap-2 px-4 py-2.5">
        {expired ? (
          <p className="animate-time-up font-extrabold text-help-ink">
            <Glyph name="alarm" className="mr-1.5 size-5" />
            {c.timeUp}
            <span className="ml-2 text-sm font-bold">{c.timeUpSub}</span>
          </p>
        ) : (
          <>
            <Glyph
              name="stopwatch"
              className={cn('size-5', warn ? 'text-help-ink' : 'text-brand-ink')}
            />
            <span className="text-sm font-bold text-muted">{c.remaining}</span>
            <span
              className={cn(
                'tnum text-2xl leading-none font-extrabold',
                warn ? 'text-help-ink' : 'text-brand-ink',
              )}
            >
              {clock}
            </span>
          </>
        )}
      </div>
      <div className="h-1.5 bg-surface/70">
        <div
          className={cn(
            'h-full transition-[width] duration-1000 ease-linear',
            warn || expired ? 'bg-help' : 'bg-brand',
          )}
          style={{ width: `${countdown.fraction * 100}%` }}
        />
      </div>
    </div>
  );
}
