import { Plus, TimerOff } from 'lucide-react';
import { sound } from '@/lib/sound';
import { useEffect, useRef } from 'react';
import { Glyph } from '@/components/icons/Glyph';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { CompactSelect } from '@/components/ui/CompactSelect';
import { Segmented } from '@/components/ui/Segmented';
import { cn } from '@/lib/cn';
import { formatClock, formatDuration, useCountdown } from '@/lib/countdown';
import type { TeacherView } from '@/types/protocol';
import { hostCopy } from './copy';
import type { BusyKey } from './HostConsole';

/**
 * The teaching timer while groups are formed: a big, projector-legible countdown with
 * +1 min / stop, or (when none runs) a one-tap start with the room's default length.
 */
export function TimerControl({
  view,
  clockOffset,
  busy,
  offline,
  onStart,
  onExtend,
  onStop,
  onSettings,
  layout = 'bar',
}: {
  /** 'bar': one wide row; 'panel': a stacked card for the sidebar. */
  layout?: 'bar' | 'panel';
  view: TeacherView;
  clockOffset: number;
  busy: BusyKey;
  offline: boolean;
  onStart: (seconds: number) => void;
  onExtend: () => void;
  onStop: () => void;
  onSettings: (autoStart: boolean, seconds: number) => void;
}) {
  const t = hostCopy.timer;
  const countdown = useCountdown(view.timer, clockOffset);
  const expired = countdown?.expired ?? false;

  // The time-up bell plays once, on the transition (not when the console opens late).
  const wasRunning = useRef(false);
  useEffect(() => {
    if (!expired) {
      wasRunning.current = countdown !== null;
      return;
    }
    if (wasRunning.current) sound.play('timeUp');
    wasRunning.current = false;
  }, [expired, countdown]);
  const disabled = offline || busy !== null;
  const { autoStart, seconds } = view.timerSettings;

  if (layout === 'panel') {
    const clock = countdown ? formatClock(countdown.remainingMs) : null;
    const warn = countdown !== null && !countdown.expired && countdown.remainingMs <= 30_000;
    return (
      <Card
        variant="glass"
        className={cn(
          'p-3.5 transition-colors duration-(--duration-slow) lg:short:p-3',
          countdown?.expired
            ? 'bg-help-soft ring-2 ring-help'
            : warn
              ? 'bg-help-soft/60 ring-2 ring-help/50'
              : countdown
                ? 'bg-brand-soft/60 ring-2 ring-brand/25'
                : '',
        )}
      >
        <div className="flex items-center gap-2.5 px-0.5">
          <span
            className={cn(
              'grid size-9 shrink-0 place-items-center rounded-full',
              countdown?.expired || warn
                ? 'bg-help text-white dark:text-canvas'
                : 'bg-help-soft text-help-ink',
            )}
          >
            <Glyph name={countdown?.expired ? 'alarm' : 'stopwatch'} className="size-5" />
          </span>
          <span className="min-w-0 flex-1 font-extrabold text-ink">{t.label}</span>
          {countdown && !countdown.expired ? (
            <span className="text-xs font-bold text-muted">{t.remaining}</span>
          ) : null}
          {/* Phones: the clock sits in this row, so the card stays one compact block. */}
          {countdown && clock && !countdown.expired ? (
            <span
              className={cn(
                'tnum text-3xl leading-none font-extrabold lg:hidden',
                warn ? 'text-help-ink' : 'text-brand-ink',
              )}
              aria-hidden="true"
            >
              {clock}
            </span>
          ) : null}
        </div>

        {countdown && clock ? (
          <>
            <div
              className={cn(
                'mt-2 flex items-end justify-between gap-3 px-0.5',
                !countdown.expired && 'max-lg:sr-only',
              )}
              role="timer"
              aria-label={t.ariaRemaining(clock)}
            >
              {countdown.expired ? (
                <span className="animate-time-up text-3xl font-extrabold text-help-ink">
                  {t.timeUp}
                </span>
              ) : (
                <span
                  className={cn(
                    'tnum text-5xl leading-none font-extrabold',
                    warn ? 'text-help-ink' : 'text-brand-ink',
                  )}
                >
                  {clock}
                </span>
              )}
            </div>
            <div className="relative mt-3 h-2 overflow-hidden rounded-full bg-surface/80 max-lg:mt-2.5">
              <div
                className={cn(
                  'absolute inset-y-0 left-0 rounded-full transition-[width] duration-1000 ease-linear',
                  warn || countdown.expired ? 'bg-help' : 'bg-brand',
                )}
                style={{ width: `${countdown.fraction * 100}%` }}
              />
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 max-lg:mt-2.5">
              <Button
                size="sm"
                variant="secondary"
                loading={busy === 'host.timer_extend'}
                disabled={disabled}
                onClick={onExtend}
                icon={<Plus aria-hidden="true" />}
              >
                {t.extend}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                loading={busy === 'host.timer_stop'}
                disabled={disabled}
                onClick={onStop}
                icon={<TimerOff aria-hidden="true" />}
              >
                {t.stop}
              </Button>
            </div>
          </>
        ) : (
          <>
            <div className="mt-3 flex items-center gap-2 lg:short:mt-2">
              <Button
                variant="secondary"
                className="min-w-0 flex-1"
                loading={busy === 'host.timer_start'}
                disabled={disabled}
                onClick={() => onStart(seconds)}
                icon={<Glyph name="stopwatch" className="size-5" />}
              >
                {t.startShort}
              </Button>
              <CompactSelect
                large
                label={t.duration}
                value={String(seconds)}
                disabled={disabled}
                onChange={(v) => onSettings(autoStart, Number(v))}
                options={t.presets.map((p) => ({ value: String(p), label: formatDuration(p) }))}
              />
            </div>
            <label className="mt-2.5 flex cursor-pointer items-center gap-2 px-0.5 text-[13px] font-bold text-ink-2 lg:short:mt-2">
              <input
                type="checkbox"
                className="size-4 accent-(--brand)"
                checked={autoStart}
                disabled={disabled}
                onChange={(e) => onSettings(e.target.checked, seconds)}
              />
              {t.autoNext}
            </label>
          </>
        )}
      </Card>
    );
  }

  if (!countdown) {
    return (
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-lg bg-surface-2/70 p-3 ring-1 ring-line ring-inset">
        <Button
          variant="secondary"
          loading={busy === 'host.timer_start'}
          disabled={disabled}
          onClick={() => onStart(seconds)}
          icon={<Glyph name="stopwatch" className="size-5" />}
        >
          {t.start(formatDuration(seconds))}
        </Button>
        <DurationPicker
          value={seconds}
          disabled={disabled}
          onChange={(next) => onSettings(autoStart, next)}
        />
        <label className="flex cursor-pointer items-center gap-2 text-sm font-bold text-ink-2">
          <input
            type="checkbox"
            className="size-4 accent-(--brand)"
            checked={autoStart}
            disabled={disabled}
            onChange={(e) => onSettings(e.target.checked, seconds)}
          />
          {t.autoNext}
        </label>
      </div>
    );
  }

  const clock = formatClock(countdown.remainingMs);
  const warn = !countdown.expired && countdown.remainingMs <= 30_000;
  return (
    <div
      className={cn(
        'flex flex-wrap items-center gap-x-5 gap-y-3 rounded-lg p-3 pl-4 ring-2 transition-colors ring-inset',
        countdown.expired
          ? 'bg-help-soft ring-help'
          : warn
            ? 'bg-help-soft/60 ring-help/50'
            : 'bg-brand-soft/70 ring-brand/25',
      )}
    >
      <div
        className="flex min-w-0 items-center gap-3"
        role="timer"
        aria-label={t.ariaRemaining(clock)}
      >
        {countdown.expired ? (
          <span className="animate-time-up text-2xl font-extrabold text-help-ink sm:text-3xl">
            <Glyph name="alarm" className="mr-2 size-8" />
            {t.timeUp}
          </span>
        ) : (
          <>
            <Glyph
              name="stopwatch"
              className={cn('size-7 shrink-0', warn ? 'text-help-ink' : 'text-brand-ink')}
            />
            <span className="text-sm font-bold text-muted">{t.remaining}</span>
            <span
              className={cn(
                'tnum text-4xl leading-none font-extrabold sm:text-5xl',
                warn ? 'text-help-ink' : 'text-brand-ink',
              )}
            >
              {clock}
            </span>
          </>
        )}
      </div>
      <div className="relative h-2 min-w-24 flex-1 overflow-hidden rounded-full bg-surface/80">
        <div
          className={cn(
            'absolute inset-y-0 left-0 rounded-full transition-[width] duration-1000 ease-linear',
            warn || countdown.expired ? 'bg-help' : 'bg-brand',
          )}
          style={{ width: `${countdown.fraction * 100}%` }}
        />
      </div>
      <div className="flex gap-2">
        <Button
          size="sm"
          variant="secondary"
          loading={busy === 'host.timer_extend'}
          disabled={disabled}
          onClick={onExtend}
          icon={<Plus aria-hidden="true" />}
        >
          {t.extend}
        </Button>
        <Button
          size="sm"
          variant="ghost"
          loading={busy === 'host.timer_stop'}
          disabled={disabled}
          onClick={onStop}
          icon={<TimerOff aria-hidden="true" />}
        >
          {t.stop}
        </Button>
      </div>
    </div>
  );
}

/** Timer length presets (1 / 2 / 3 / 5 / 10 min). */
export function DurationPicker({
  value,
  onChange,
  disabled,
  className,
}: {
  value: number;
  onChange: (seconds: number) => void;
  disabled?: boolean;
  className?: string;
}) {
  const t = hostCopy.timer;
  return (
    <Segmented
      label={t.duration}
      options={t.presets.map((preset) => ({
        value: preset,
        label: formatDuration(preset),
      }))}
      value={value}
      onChange={onChange}
      disabled={disabled}
      className={className}
    />
  );
}
