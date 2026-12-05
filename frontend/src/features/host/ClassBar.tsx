import { ChevronDown } from 'lucide-react';
import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Glyph } from '@/components/icons/Glyph';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Modal } from '@/components/ui/Modal';
import { Popover } from '@/components/ui/Popover';
import { cn } from '@/lib/cn';
import { formatClock, useCountdown, type Countdown } from '@/lib/countdown';
import { sound } from '@/lib/sound';
import { useMediaQuery, WIDE_QUERY } from '@/lib/useMediaQuery';
import type { TeacherView } from '@/types/protocol';
import { AnswersBreakdown, MiniAnswerBar } from './AnswersBreakdown';
import { hostCopy, statusShort } from './copy';
import { LockedTitle, type Act } from './ControlBar';
import type { BusyKey } from './HostConsole';
import { nextReadiness, recheckProgress } from './logic';
import { QuestionTitleField } from './QuestionTitleField';
import { TimerControl } from './TimerControl';
import { useTitleDraft } from './useTitleDraft';

export interface TimerActions {
  onStart: (seconds: number) => void;
  onExtend: () => void;
  onStop: () => void;
  onSettings: (autoStart: boolean, seconds: number) => void;
}

/**
 * The in-class bar (ANSWERING / MATCHED). One calm band that answers "where are we and what
 * do I press next": the question, one progress meter (answers, or groups done) and the one
 * action that moves the class on. That action stays quiet until the class looks ready (80 %
 * of the groups done, everyone done, or time up), then lights up in the brand colour — the
 * only brand-coloured thing on the screen.
 *
 * Wide: a single row above the groups. Phones: a status strip (progress, timer, calls) that
 * scrolls away with the page, and a dock at the bottom edge with the actions (thumb reach).
 * The next question's title is confirmed in a dialog, so it never takes room in class.
 */
export function ClassBar({
  view,
  busy,
  offline,
  act,
  clockOffset,
  callCount,
  onJumpToCalls,
  onOpenPlan,
  locked = false,
  timer,
}: {
  view: TeacherView;
  busy: BusyKey;
  offline: boolean;
  act: Act;
  clockOffset: number;
  callCount: number;
  onJumpToCalls: () => void;
  onOpenPlan: () => void;
  /** Demo: questions come only from the fixed plan. */
  locked?: boolean;
  timer: TimerActions;
}) {
  const c = hostCopy.control;
  const cb = hostCopy.classBar;
  const wide = useMediaQuery(WIDE_QUERY);
  const hintId = useId();
  const countdown = useCountdown(view.timer, clockOffset);
  useTimeUpBell(countdown);

  const matched = view.status === 'MATCHED';
  const recheck = matched && view.recheckEnabled ? recheckProgress(view.groups) : null;
  const draft = useTitleDraft(view, locked);
  const readiness = matched
    ? nextReadiness(view.doneGroups, view.groups.length, countdown?.expired ?? false)
    : null;
  const disabled = busy !== null || offline;

  // The dialog belongs to one phase: once the next question starts it is gone for good.
  const [nextOpenFor, setNextOpenFor] = useState<string | null>(null);
  const nextOpen = nextOpenFor === draft.phaseKey;

  const hint = !matched
    ? view.totalAnswered === 0
      ? c.hintAnsweringEmpty
      : c.hintAnswering(view.totalAnswered, view.totalJoined)
    : draft.lockedOut
      ? hostCopy.demo.lastHint
      : readiness === 'all'
        ? cb.readyAll
        : readiness === 'time'
          ? cb.readyTime
          : readiness === 'most'
            ? cb.readyMost(view.doneGroups, view.groups.length)
            : draft.sendTitle
              ? cb.nextPreview(draft.sendTitle)
              : c.hintMatched;

  const unanswered = view.unansweredNames.length;
  const match = () =>
    void act(
      { type: 'host.match' },
      unanswered > 0 ? { confirm: hostCopy.confirm.matchUnanswered(unanswered) } : undefined,
    );
  const rematch = () =>
    void act(
      { type: 'host.match' },
      {
        confirm: view.recheckEnabled
          ? hostCopy.confirm.rematchWithRecheck
          : hostCopy.confirm.rematch,
      },
    );
  const endLesson = (withConfirm: boolean) =>
    void act(
      { type: 'host.end' },
      withConfirm ? { confirm: { ...hostCopy.confirm.end, tone: 'danger' } } : undefined,
    );

  const lit = readiness !== null;
  const size = 'lg';
  // Phones: two actions share ~340px of dock, so they trade the roomy lg padding for label room.
  const dockPad = !wide && 'px-4';
  const actions: ReactNode = !matched ? (
    <Button
      size={size}
      variant="primary"
      className={cn(wide ? 'min-w-64' : ['min-w-0 flex-1', dockPad])}
      loading={busy === 'host.match'}
      disabled={disabled || view.totalAnswered === 0}
      onClick={match}
      aria-describedby={hintId}
      icon={<Glyph name="pair" className="size-6" />}
    >
      <span className="truncate">{c.match}</span>
    </Button>
  ) : (
    <>
      <Button
        size={size}
        variant="secondary"
        loading={busy === 'host.match'}
        disabled={disabled}
        onClick={rematch}
        aria-label={c.rematch}
        title={c.rematch}
        className={cn(
          wide
            ? '@max-[66rem]/bar:w-14 @max-[66rem]/bar:px-0'
            : [dockPad, 'max-[359px]:w-14 max-[359px]:px-0'],
        )}
        icon={<Glyph name="shuffle" className="size-5" />}
      >
        <span className={cn(wide ? '@max-[66rem]/bar:sr-only' : 'max-[359px]:sr-only')}>
          {c.rematch}
        </span>
      </Button>
      {draft.lockedOut ? (
        <Button
          size={size}
          variant={lit ? 'primary' : 'dark'}
          className={cn(wide ? 'min-w-60' : ['min-w-0 flex-1', dockPad])}
          loading={busy === 'host.end'}
          disabled={disabled}
          onClick={() => endLesson(false)}
          aria-describedby={hintId}
          title={hostCopy.demo.finish}
          icon={<Glyph name="flag" className="size-5" />}
        >
          {/* Phones: the short label never clips; the hint it points to says the rest. */}
          <span className="truncate">
            {wide ? hostCopy.demo.finish : hostCopy.demo.finishShort}
          </span>
        </Button>
      ) : (
        <Button
          size={size}
          variant={lit ? 'primary' : 'secondary'}
          silent={!lit}
          className={cn(
            wide ? 'min-w-52' : ['min-w-0 flex-1', dockPad],
            // Ready: a soft halo, once, so the change is noticed without a sound.
            lit && 'animate-pop-in ring-4 ring-brand/20',
          )}
          disabled={disabled}
          onClick={() => setNextOpenFor(draft.phaseKey)}
          aria-haspopup="dialog"
          aria-describedby={hintId}
          icon={<Glyph name="next" className="size-5" />}
        >
          <span className="truncate">{cb.next}</span>
        </Button>
      )}
    </>
  );

  return (
    <>
      <Card
        variant="glass"
        className={cn(
          '@container/bar print:hidden',
          // Phones: scrolls away with the page so the groups get the whole screen; the
          // actions stay within thumb reach in the dock.
          wide ? 'px-5 py-3.5' : 'px-3.5 py-2.5',
        )}
      >
        <div className="flex items-center gap-4">
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1.5 text-xs font-extrabold text-muted">
              <span className="tnum rounded-full bg-surface-2 px-2 py-0.5 text-ink-2 ring-1 ring-line">
                {cb.question(view.round)}
              </span>
              <span className="truncate">{statusShort[view.status]}</span>
            </p>
            <h1
              className={cn(
                'mt-1 truncate font-extrabold tracking-tight text-ink',
                wide ? 'text-xl' : 'text-base',
              )}
              title={view.title}
            >
              {hostCopy.headerTitle(view.status, view.title)}
            </h1>
            <p
              id={hintId}
              className={cn(
                'mt-0.5 text-sm',
                wide ? 'truncate' : 'line-clamp-2 text-[13px] leading-snug',
                lit ? 'font-bold text-brand-ink' : 'text-muted',
                !wide && !lit && 'sr-only',
              )}
              aria-live="polite"
            >
              {lit ? <Glyph name="sparkle" className="mr-1 size-4 align-[-0.2em]" /> : null}
              {hint}
            </p>
          </div>
          {wide ? (
            <>
              <Meter view={view} />
              {matched ? <AnswersButton view={view} /> : null}
              <div className="flex shrink-0 items-center gap-2">{actions}</div>
            </>
          ) : null}
        </div>

        {!wide ? (
          matched ? (
            <>
              <div className="mt-2 grid grid-cols-3 gap-1.5">
                <DoneTile view={view} />
                <TimerTile
                  view={view}
                  countdown={countdown}
                  clockOffset={clockOffset}
                  busy={busy}
                  offline={offline}
                  timer={timer}
                />
                <CallsTile count={callCount} off={!view.helpCallEnabled} onJump={onJumpToCalls} />
              </div>
              {recheck && recheck.asked > 0 ? (
                <RecheckStrip answered={recheck.answered} asked={recheck.asked} />
              ) : null}
            </>
          ) : (
            <Meter view={view} className="mt-2.5 w-full" />
          )
        ) : null}
      </Card>

      {!wide ? <Dock>{actions}</Dock> : null}

      {matched && !draft.lockedOut ? (
        <NextQuestionDialog
          open={nextOpen}
          onClose={() => setNextOpenFor(null)}
          draft={draft}
          locked={locked}
          busy={busy}
          disabled={disabled}
          onOpenPlan={onOpenPlan}
          onStart={() =>
            void act({
              type: 'host.next_round',
              title: draft.sendTitle,
              planItemId: draft.planItemId,
            })
          }
          onEnd={() => endLesson(true)}
        />
      ) : null}
    </>
  );
}

/** The time-up bell, once per timer, on the transition (not when the console opens late). */
function useTimeUpBell(countdown: Countdown | null) {
  const wasRunning = useRef(false);
  const expired = countdown?.expired ?? false;
  const running = countdown !== null;
  useEffect(() => {
    if (!expired) {
      wasRunning.current = running;
      return;
    }
    if (wasRunning.current) sound.play('timeUp');
    wasRunning.current = false;
  }, [expired, running]);
}

/** One progress meter: answers while answering, finished groups while teaching. */
function Meter({ view, className }: { view: TeacherView; className?: string }) {
  const cb = hostCopy.classBar;
  const matched = view.status === 'MATCHED';
  const value = matched ? view.doneGroups : view.totalAnswered;
  const total = matched ? view.groups.length : Math.max(view.totalJoined, view.totalAnswered, 1);
  const recheck = matched && view.recheckEnabled ? recheckProgress(view.groups) : null;
  const complete = value >= total;
  return (
    <div
      className={cn('w-44 shrink-0', className)}
      aria-live="polite"
      aria-label={
        matched ? cb.doneAria(value, total) : cb.answeredAria(view.totalAnswered, view.totalJoined)
      }
    >
      <p className="flex items-baseline justify-between gap-2" aria-hidden="true">
        <span className="text-xs font-extrabold text-muted">{matched ? cb.done : cb.answered}</span>
        <span className="tnum font-extrabold text-ink">
          <span className="text-2xl leading-none">{value}</span>
          <span className="text-sm text-muted">
            {' '}
            / {matched ? total : view.totalJoined}
            {matched ? '' : cb.peopleUnit}
          </span>
        </span>
      </p>
      <span
        className="mt-1.5 block h-2 overflow-hidden rounded-full bg-surface-3"
        aria-hidden="true"
      >
        <span
          className={cn(
            'block h-full rounded-full transition-[width,background-color] duration-500 ease-(--ease-out-soft)',
            // Green only means "done"; progress on the way is neutral.
            matched || complete ? 'bg-ok' : 'bg-ink-2/70',
          )}
          style={{ width: `${Math.min(100, (value / total) * 100)}%` }}
        />
      </span>
      {recheck && recheck.asked > 0 ? (
        <p className="tnum mt-1 truncate text-[11px] font-bold text-muted">
          {cb.recheck(recheck.answered, recheck.asked)}
        </p>
      ) : null}
    </div>
  );
}

/** The answers of this question, one tap away (they were read before matching). */
function AnswersButton({ view }: { view: TeacherView }) {
  const cb = hostCopy.classBar;
  return (
    <Popover
      label={cb.answers}
      width={400}
      trigger={(props) => (
        <button
          type="button"
          {...props}
          aria-label={cb.answersAria}
          className="hidden h-14 shrink-0 flex-col justify-center gap-1.5 rounded-md px-3 text-left ring-1 ring-line transition-colors ring-inset hover:bg-surface-2 @min-[60rem]/bar:flex"
        >
          <span className="flex items-center gap-1 text-xs font-extrabold text-ink-2">
            {cb.answers}
            <ChevronDown className="size-3.5 text-faint" aria-hidden="true" />
          </span>
          <MiniAnswerBar view={view} className="w-24" />
        </button>
      )}
    >
      <AnswersBreakdown view={view} />
    </Popover>
  );
}

const TILE =
  'flex h-13 min-w-0 flex-col justify-center rounded-md px-2.5 text-left ring-1 ring-inset transition-colors';

function TileLabel({ children }: { children: ReactNode }) {
  return <span className="truncate text-[11px] leading-tight font-extrabold">{children}</span>;
}

/** Phones: compact もう一回チェック progress strip inside the class bar. */
function RecheckStrip({ answered, asked }: { answered: number; asked: number }) {
  const cb = hostCopy.classBar;
  const all = asked > 0 && answered >= asked;
  return (
    <div
      className={cn(
        'mt-2 flex items-center justify-between gap-2.5 rounded-md px-2.5 py-1.5 ring-1 transition-colors ring-inset',
        all ? 'bg-ok-soft/75 text-ok-ink ring-ok/35' : 'bg-surface/90 text-ink-2 ring-line',
      )}
      aria-live="polite"
      aria-label={hostCopy.recheck.progressAria(answered, asked)}
    >
      <span className="tnum truncate text-xs font-extrabold" aria-hidden="true">
        {cb.recheck(answered, asked)}
      </span>
      <span
        className="block h-1.5 w-20 shrink-0 overflow-hidden rounded-full bg-surface-3"
        aria-hidden="true"
      >
        <span
          className={cn(
            'block h-full rounded-full transition-[width,background-color] duration-500 ease-(--ease-out-soft)',
            all ? 'bg-ok' : 'bg-ink-2/65',
          )}
          style={{ width: `${Math.min(100, (answered / asked) * 100)}%` }}
        />
      </span>
    </div>
  );
}

function DoneTile({ view }: { view: TeacherView }) {
  const cb = hostCopy.classBar;
  const total = view.groups.length;
  const all = total > 0 && view.doneGroups >= total;
  return (
    <div
      className={cn(
        TILE,
        all ? 'bg-ok-soft text-ok-ink ring-ok/40' : 'bg-surface text-muted ring-line',
      )}
      aria-live="polite"
      aria-label={cb.doneAria(view.doneGroups, total)}
    >
      <TileLabel>{cb.doneShort}</TileLabel>
      <span className="tnum truncate text-ink" aria-hidden="true">
        <b className="text-lg leading-tight font-extrabold">{view.doneGroups}</b>
        <span className="text-xs font-bold text-muted"> / {total}</span>
      </span>
      <span
        className="mt-0.5 block h-1 overflow-hidden rounded-full bg-surface-3"
        aria-hidden="true"
      >
        <span
          className="block h-full rounded-full bg-ok transition-[width] duration-500"
          style={{ width: `${total ? (view.doneGroups / total) * 100 : 0}%` }}
        />
      </span>
    </div>
  );
}

function TimerTile({
  view,
  countdown,
  clockOffset,
  busy,
  offline,
  timer,
}: {
  view: TeacherView;
  countdown: Countdown | null;
  clockOffset: number;
  busy: BusyKey;
  offline: boolean;
  timer: TimerActions;
}) {
  const cb = hostCopy.classBar;
  const clock = countdown ? formatClock(countdown.remainingMs) : null;
  const warn = countdown !== null && (countdown.expired || countdown.remainingMs <= 30_000);
  return (
    <Popover
      label={hostCopy.timer.label}
      width={320}
      align="start"
      trigger={(props) => (
        <button
          type="button"
          {...props}
          aria-label={clock && !countdown?.expired ? cb.timerAria(clock) : cb.timerIdleAria}
          className={cn(
            TILE,
            'active:scale-[0.98]',
            warn
              ? 'bg-help-soft text-help-ink ring-help/50'
              : 'bg-surface text-muted ring-line active:bg-surface-2',
          )}
        >
          <TileLabel>
            <Glyph
              name={countdown?.expired ? 'alarm' : 'stopwatch'}
              className="mr-0.5 size-3.5 align-[-0.2em]"
            />
            {cb.timer}
          </TileLabel>
          <span
            className={cn(
              'tnum truncate text-lg leading-tight font-extrabold',
              warn ? 'text-help-ink' : clock ? 'text-ink' : 'text-faint',
            )}
            aria-hidden="true"
          >
            {countdown?.expired ? cb.timerUp : (clock ?? hostCopy.timer.startShort)}
          </span>
        </button>
      )}
    >
      <TimerControl
        layout="bare"
        view={view}
        clockOffset={clockOffset}
        busy={busy}
        offline={offline}
        onStart={timer.onStart}
        onExtend={timer.onExtend}
        onStop={timer.onStop}
        onSettings={timer.onSettings}
      />
    </Popover>
  );
}

function CallsTile({
  count,
  off,
  onJump,
}: {
  count: number;
  /** 先生をよぶ is off: says so, and still jumps to the calls card (its switch is there). */
  off: boolean;
  onJump: () => void;
}) {
  const cb = hostCopy.classBar;
  const h = hostCopy.helpCalls;
  const active = count > 0;
  return (
    <button
      type="button"
      onClick={onJump}
      disabled={!active && !off}
      aria-label={off ? cb.callsOffAria : cb.callsAria(count)}
      className={cn(
        TILE,
        active
          ? 'bg-help text-white ring-help active:scale-[0.98] dark:text-canvas'
          : 'bg-surface text-muted ring-line disabled:cursor-default',
      )}
    >
      <TileLabel>
        <Glyph
          name="bell"
          className={cn(
            'mr-0.5 size-3.5 origin-[50%_20%] align-[-0.2em]',
            active && 'animate-bell-ring',
          )}
        />
        {cb.callsShort}
      </TileLabel>
      {off ? (
        <span
          className="truncate text-lg leading-tight font-extrabold text-faint"
          aria-hidden="true"
        >
          {cb.callsOff}
        </span>
      ) : (
        <span className="tnum truncate" aria-hidden="true">
          <b className={cn('text-lg leading-tight font-extrabold', !active && 'text-faint')}>
            {count}
          </b>
          <span className="text-xs font-bold"> {h.countUnit}</span>
        </span>
      )}
    </button>
  );
}

/**
 * Phones: the actions at the bottom edge (thumb reach), outside every glass panel (a
 * backdrop-filter ancestor would trap `position: fixed`). Its height is published as
 * `--dock-h`, so the page and the toasts keep clear of it.
 */
function Dock({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement | null>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const root = document.documentElement;
    const publish = () => root.style.setProperty('--dock-h', `${el.offsetHeight}px`);
    publish();
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(publish) : null;
    observer?.observe(el);
    return () => {
      observer?.disconnect();
      root.style.removeProperty('--dock-h');
    };
  }, []);
  return createPortal(
    <div
      ref={ref}
      className="glass-bar safe-px fixed inset-x-0 bottom-0 z-30 border-t border-line/70 pt-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] print:hidden"
    >
      <div className="mx-auto flex w-full max-w-xl items-center gap-2">{children}</div>
    </div>,
    document.body,
  );
}

function NextQuestionDialog({
  open,
  onClose,
  draft,
  locked,
  busy,
  disabled,
  onOpenPlan,
  onStart,
  onEnd,
}: {
  open: boolean;
  onClose: () => void;
  draft: ReturnType<typeof useTitleDraft>;
  locked: boolean;
  busy: BusyKey;
  disabled: boolean;
  onOpenPlan: () => void;
  onStart: () => void;
  onEnd: () => void;
}) {
  const cb = hostCopy.classBar;
  const inputId = useId();
  // Mouse/trackpad: straight into the title. Touch: no keyboard over the dialog.
  const fine = useMediaQuery('(pointer: fine)');
  return (
    <Modal
      open={open}
      onClose={onClose}
      size="md"
      title={cb.nextTitle(draft.questionNumber)}
      description={cb.nextDescription}
      initialFocus={fine && !locked ? draft.inputRef : undefined}
    >
      <form
        noValidate
        className="flex flex-col"
        onSubmit={(e) => {
          e.preventDefault();
          if (disabled) return;
          if (draft.requireTitle()) onStart();
        }}
      >
        {locked ? (
          draft.next ? (
            <LockedTitle label={draft.label} title={draft.next.title} />
          ) : null
        ) : (
          <QuestionTitleField
            id={inputId}
            label={draft.label}
            onOpenPlan={onOpenPlan}
            {...draft.fieldProps}
          />
        )}
        <Button
          type="submit"
          size="lg"
          block
          variant="primary"
          className={cn(
            'mt-2',
            draft.blocked && 'opacity-55 saturate-50 hover:opacity-70 active:scale-100',
          )}
          loading={busy === 'host.next_round'}
          disabled={disabled}
          aria-disabled={draft.blocked || undefined}
          title={draft.blocked ? hostCopy.control.ctaBlocked : undefined}
          icon={<Glyph name="next" className="size-5" />}
        >
          {cb.startNext(draft.questionNumber)}
        </Button>
        <div
          className="my-3 flex items-center gap-3 text-xs font-bold text-faint"
          aria-hidden="true"
        >
          <span className="h-px flex-1 bg-line" />
          {cb.or}
          <span className="h-px flex-1 bg-line" />
        </div>
        <Button
          variant="ghost"
          block
          // A long, consequential label: wraps onto two balanced lines on narrow phones,
          // never clipped. The flag sits inline so it stays beside the first word.
          className="h-auto min-h-11 py-2.5 leading-snug whitespace-normal"
          loading={busy === 'host.end'}
          disabled={disabled}
          onClick={onEnd}
        >
          <span className="text-center text-balance">
            <Glyph name="flag" className="mr-1.5 inline size-4 align-[-0.15em]" />
            {cb.endInstead}
          </span>
        </Button>
      </form>
    </Modal>
  );
}
