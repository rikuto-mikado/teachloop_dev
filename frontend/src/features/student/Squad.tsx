import { AnimatePresence, m } from 'motion/react';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { GroupMarkBadge } from '@/components/group/GroupMarkBadge';
import { Glyph } from '@/components/icons/Glyph';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/cn';
import { groupMark, MARK_CLASSES } from '@/lib/groupMark';
import type { SquadOffer, SquadView, SquadVisit } from '@/types/protocol';
import { studentCopy } from './copy';

const EASE = [0.22, 1, 0.36, 1] as const;

/** What the student's おたすけ隊 controls send (each sends one action). */
export interface SquadActions {
  /** Which control is sending right now (one at a time). */
  sending: 'join' | 'respond' | 'finish' | null;
  disabled: boolean;
  onJoin: (active: boolean) => void;
  onRespond: (groupNo: number, accept: boolean) => void;
  onFinish: () => void;
}

/**
 * おたすけ隊, once the student's own group is done: an inviting, optional card to join;
 * a calm standby state (leave any time); and, while helping, the group they are with.
 * The offer itself is the full-screen `SquadOfferPrompt`, so it cannot be missed.
 */
export function SquadPanel({
  squad,
  helpedCount,
  visitChat,
  ...actions
}: SquadActions & {
  squad: SquadView;
  helpedCount: number;
  /** The visited group's chat entry (phones); null where the chat sits beside the card. */
  visitChat: ReactNode;
}) {
  const c = studentCopy.squad;
  const { sending, disabled, onJoin } = actions;
  return (
    <AnimatePresence mode="popLayout" initial={false}>
      {squad.status === 'helping' && squad.visit ? (
        <m.div
          key="helping"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.97 }}
          transition={{ duration: 0.22, ease: EASE }}
        >
          <SquadVisitCard visit={squad.visit} chat={visitChat} {...actions} />
        </m.div>
      ) : squad.status === 'off' ? (
        <m.section
          key="off"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.97 }}
          transition={{ duration: 0.22, ease: EASE }}
          className="rounded-lg bg-surface px-4 py-3.5 text-left shadow-soft ring-1 ring-unsure/35 ring-inset"
          aria-labelledby="squad-invite"
        >
          <div className="flex items-center gap-3">
            <span className="grid size-11 shrink-0 place-items-center rounded-full bg-unsure-soft text-unsure-ink">
              <Glyph name="helper" className="size-6" />
            </span>
            <span className="min-w-0 flex-1">
              <span id="squad-invite" className="block text-[15px] font-extrabold text-ink">
                {c.inviteTitle}
              </span>
              <span className="block text-[13px] leading-snug font-bold text-muted">
                {squad.missed ? c.missed : c.inviteSub}
              </span>
            </span>
          </div>
          <Button
            className="mt-3"
            variant="secondary"
            block
            loading={sending === 'join'}
            disabled={disabled}
            onClick={() => onJoin(true)}
            icon={<Glyph name="helper" className="size-5 text-unsure" />}
          >
            {c.join}
          </Button>
          {helpedCount > 0 ? <HelpedSoFar n={helpedCount} /> : null}
        </m.section>
      ) : (
        // Standby, and offered (the prompt is on top; this stays calm underneath).
        <m.div
          key="standby"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.97 }}
          transition={{ duration: 0.22, ease: EASE }}
          className="flex items-center gap-3 rounded-lg bg-unsure-soft py-3 pr-1.5 pl-3 text-left text-unsure-ink ring-2 ring-unsure/40 ring-inset"
          role="status"
        >
          <span className="relative grid size-12 shrink-0 place-items-center rounded-md bg-surface/90">
            <Glyph name="helper" className="size-7" />
            {/* A quiet "listening" dot: on standby, ready for the next group. */}
            <span className="absolute top-1.5 right-1.5 flex size-2.5" aria-hidden="true">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-unsure opacity-60 motion-reduce:hidden" />
              <span className="relative inline-flex size-2.5 rounded-full bg-unsure" />
            </span>
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[15px] font-extrabold">{c.standbyTitle}</span>
            <span className="block text-[13px] leading-snug font-bold opacity-85">
              {c.standbySub}
            </span>
            {helpedCount > 0 ? (
              <span className="tnum mt-0.5 block text-xs font-extrabold opacity-75">
                {c.helpedSoFar(helpedCount)}
              </span>
            ) : null}
          </span>
          <button
            type="button"
            onClick={() => onJoin(false)}
            disabled={disabled || sending !== null}
            aria-label={c.leaveAria}
            className="grid h-11 min-w-16 shrink-0 place-items-center rounded-md px-3 text-sm font-extrabold transition-colors hover:bg-surface/70 disabled:opacity-60"
          >
            {c.leave}
          </button>
        </m.div>
      )}
    </AnimatePresence>
  );
}

function HelpedSoFar({ n }: { n: number }) {
  return (
    <p className="tnum mt-2 text-center text-xs font-extrabold text-unsure-ink">
      {studentCopy.squad.helpedSoFar(n)}
    </p>
  );
}

/** While helping: the group they are with (mark, number, members), and おたすけ完了. */
function SquadVisitCard({
  visit,
  chat,
  sending,
  disabled,
  onFinish,
}: SquadActions & { visit: SquadVisit; chat: ReactNode }) {
  const c = studentCopy.squad;
  const tone = MARK_CLASSES[groupMark(visit.groupNo).color];
  return (
    <section
      className="rounded-xl bg-surface p-4 text-left shadow-card ring-2 ring-unsure/45 ring-inset"
      aria-labelledby="squad-visit"
    >
      <p className="flex items-center gap-1.5 text-xs font-extrabold text-unsure-ink">
        <Glyph name="helper" className="size-4" />
        {c.visitEyebrow}
      </p>
      <div className="mt-2 flex items-center gap-3">
        {visit.groupType !== 'all_help' ? (
          <GroupMarkBadge groupNo={visit.groupNo} size="lg" />
        ) : null}
        <span className="min-w-0 flex-1">
          <span id="squad-visit" className="tnum block text-xl font-extrabold text-ink">
            {c.visitTitle(visit.groupNo)}
          </span>
          <span className="block text-[13px] leading-snug font-bold text-muted">{c.visitTip}</span>
        </span>
      </div>
      {visit.members.length > 0 ? (
        <>
          <p className="mt-3 text-xs font-bold text-muted">{c.visitMembers}</p>
          <ul className="mt-1.5 flex flex-wrap gap-1.5">
            {visit.members.map((p, i) => (
              <li
                key={`${p.name}-${i}`}
                className={cn(
                  'max-w-full truncate rounded-full px-3 py-1 text-sm font-extrabold ring-1 ring-inset',
                  'bg-surface-2 text-ink ring-line',
                )}
              >
                <span
                  className={cn('mr-1.5 inline-block size-2 rounded-full align-middle', tone.bg)}
                  aria-hidden="true"
                />
                {p.name}
                {studentCopy.match.nameSuffix}
              </li>
            ))}
          </ul>
        </>
      ) : null}
      {chat}
      <Button
        className="mt-4"
        variant="ok"
        size="lg"
        block
        loading={sending === 'finish'}
        disabled={disabled}
        onClick={onFinish}
        icon={<Glyph name="check" className="size-5" />}
      >
        {c.finish}
      </Button>
      <p className="mt-1.5 text-center text-xs font-bold text-muted">{c.finishSub}</p>
    </section>
  );
}

/** Whole seconds left until `expiresAt` (server clock), ticking a few times a second. */
function useSecondsLeft(expiresAt: number | null, clockOffset: number, max: number): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (expiresAt === null) return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [expiresAt]);
  if (expiresAt === null) return 0;
  // Derived during render; clamped so a just-arrived offer never shows more than its length.
  return Math.min(max, Math.max(0, Math.ceil((expiresAt - (now + clockOffset)) / 1000)));
}

/**
 * The offer, full screen in the asking group's colour: their mark and number huge (the
 * helper walks over and finds them by it), a countdown ring, and two clear answers. Focus
 * stays on its two buttons; it closes by itself when the offer is answered, withdrawn or
 * runs out (server state).
 */
export function SquadOfferPrompt({
  offer,
  clockOffset,
  sending,
  disabled,
  onRespond,
}: Pick<SquadActions, 'sending' | 'disabled' | 'onRespond'> & {
  offer: SquadOffer | null;
  clockOffset: number;
}) {
  const c = studentCopy.squad;
  const titleId = useId();
  const acceptRef = useRef<HTMLButtonElement | null>(null);
  const declineRef = useRef<HTMLButtonElement | null>(null);
  const seconds = useSecondsLeft(offer?.expiresAt ?? null, clockOffset, offer?.durationSec ?? 0);
  const open = offer !== null;

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    acceptRef.current?.focus({ preventScroll: true });
    try {
      if ('vibrate' in navigator) navigator.vibrate([120, 80, 120]);
    } catch {
      /* unsupported */
    }
    const onKey = (e: KeyboardEvent) => {
      // Two controls: keep focus between them (no accidental dismiss with Esc).
      if (e.key !== 'Tab') return;
      e.preventDefault();
      (document.activeElement === acceptRef.current ? declineRef : acceptRef).current?.focus();
    };
    document.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
      previous?.focus({ preventScroll: true });
    };
  }, [open]);

  const mark = offer ? groupMark(offer.groupNo) : null;
  const tone = mark ? MARK_CLASSES[mark.color] : null;
  const total = offer ? Math.max(1, offer.durationSec) : 1;
  const R = 26;
  const C = 2 * Math.PI * R;

  return createPortal(
    <AnimatePresence>
      {offer && mark && tone ? (
        <m.div
          key={`${offer.groupNo}:${offer.expiresAt}`}
          role="alertdialog"
          aria-modal="true"
          aria-labelledby={titleId}
          className={cn(
            'fixed inset-0 z-50 flex flex-col items-center justify-between overflow-y-auto text-center',
            'safe-px pt-[max(2rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]',
            offer.groupType === 'all_help' ? 'bg-unsure text-white' : [tone.bg, tone.text],
          )}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          <div className="flex flex-col items-center gap-2">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/20 px-4 py-1.5 text-base font-extrabold ring-1 ring-white/40 ring-inset">
              <Glyph name="helper" className="size-5" />
              {c.offerEyebrow}
            </span>
            <p id={titleId} className="text-lg font-extrabold opacity-95 sm:text-xl">
              {c.offerBody}
            </p>
          </div>

          <m.div
            className="flex flex-1 flex-col items-center justify-center py-4"
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 260, damping: 18, delay: 0.05 }}
          >
            <span
              className="leading-none font-black tracking-tight drop-shadow-[0_6px_24px_rgb(0_0_0/0.18)]"
              style={{ fontSize: 'min(44vmin, 18rem)' }}
              aria-hidden="true"
            >
              {offer.groupType === 'all_help' ? offer.groupNo : mark.letter}
            </span>
            <span className="mt-2 text-2xl font-extrabold">
              {studentCopy.match.group} <span className="tnum">{offer.groupNo}</span>
            </span>
          </m.div>

          <div className="flex w-full max-w-md flex-col items-center gap-3">
            {/* The time left to answer: a ring that empties, with the seconds inside. */}
            <span
              className="relative grid size-16 place-items-center"
              role="timer"
              aria-label={c.secondsAria(seconds)}
            >
              <svg viewBox="0 0 64 64" className="absolute inset-0 -rotate-90" aria-hidden="true">
                <circle
                  cx="32"
                  cy="32"
                  r={R}
                  fill="none"
                  stroke="currentColor"
                  strokeOpacity={0.25}
                  strokeWidth="5"
                />
                <circle
                  cx="32"
                  cy="32"
                  r={R}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeDasharray={C}
                  strokeDashoffset={C * (1 - seconds / total)}
                  className="transition-[stroke-dashoffset] duration-300 ease-linear motion-reduce:transition-none"
                />
              </svg>
              <span className="tnum text-xl font-black" aria-hidden="true">
                {seconds}
              </span>
            </span>
            <span className="sr-only" aria-live="polite">
              {seconds % 5 === 0 ? c.secondsLeft(seconds) : ''}
            </span>
            <button
              ref={acceptRef}
              type="button"
              onClick={() => onRespond(offer.groupNo, true)}
              disabled={disabled || sending === 'respond'}
              className={cn(
                'h-16 w-full rounded-lg bg-white text-xl font-extrabold shadow-pop transition-transform active:scale-[0.98] disabled:opacity-70',
                offer.groupType === 'all_help' ? 'text-unsure-ink' : tone.onWhite,
              )}
            >
              {c.accept}
            </button>
            <button
              ref={declineRef}
              type="button"
              onClick={() => onRespond(offer.groupNo, false)}
              disabled={disabled || sending === 'respond'}
              className="h-12 w-full rounded-lg text-base font-extrabold ring-2 ring-white/60 transition-colors ring-inset hover:bg-white/10 disabled:opacity-70"
            >
              {c.decline}
            </button>
          </div>
        </m.div>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}
