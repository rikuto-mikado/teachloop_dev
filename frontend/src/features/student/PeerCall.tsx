import { AnimatePresence, m } from 'motion/react';
import type { ReactNode } from 'react';
import { Glyph } from '@/components/icons/Glyph';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';
import { cn } from '@/lib/cn';
import { commonCopy } from '@/lib/commonCopy';
import type { PeerHelpView } from '@/types/protocol';
import { studentCopy } from './copy';

const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * Opens and closes its content smoothly when a room setting switches mid-round (the
 * teacher turns 先生をよぶ or おたすけ隊 on or off), instead of popping. It carries its own
 * bottom spacing (`gapClass`) so a list can hold it without a stray gap while it is closed:
 * the list puts a matching negative margin on the wrapper (see `MatchResult`).
 */
export function Reveal({
  show,
  gapClass,
  children,
}: {
  show: boolean;
  /** The list's gap, as bottom padding inside the moving part (e.g. `pb-3`). */
  gapClass: string;
  children: ReactNode;
}) {
  return (
    <AnimatePresence initial={false}>
      {show ? (
        <m.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1, transitionEnd: { overflow: 'visible' } }}
          exit={{ height: 0, opacity: 0, overflow: 'hidden' }}
          transition={{ duration: 0.25, ease: EASE }}
          style={{ overflow: 'hidden' }}
        >
          <div className={gapClass}>{children}</div>
        </m.div>
      ) : null}
    </AnimatePresence>
  );
}

/**
 * おたすけ隊をよぶ: a group still working asks a classmate whose group is done. One request
 * per group (any member can ask, cancel or say thanks; everyone sees the same state). The
 * server offers it to one free helper at a time, so this only ever shows where it stands:
 * asking someone, nobody free yet (said plainly, with the teacher as the other way), or who
 * is coming.
 */
export function PeerCall({
  peer,
  standby,
  teacherCallable,
  sending,
  disabled,
  onCall,
}: {
  /** The group's request (server state); null = none. */
  peer: PeerHelpView | null;
  /** Helpers on standby right now. */
  standby: number;
  /** 先生をよぶ is on, so the "nobody free" state can point to it. */
  teacherCallable: boolean;
  sending: boolean;
  disabled: boolean;
  onCall: (active: boolean) => void;
}) {
  const c = studentCopy.peer;
  const key = peer?.status ?? 'idle';
  return (
    <AnimatePresence mode="popLayout" initial={false}>
      {peer === null ? (
        <m.div
          key="idle"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
        >
          <Button
            variant="secondary"
            size="lg"
            block
            loading={sending}
            disabled={disabled}
            onClick={() => onCall(true)}
            className="h-auto min-h-14 justify-start py-2.5 text-left"
            icon={
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-unsure-soft text-unsure-ink">
                <Glyph name="helper" className="size-5" />
              </span>
            }
          >
            <span className="flex min-w-0 flex-col whitespace-normal">
              <span className="font-extrabold text-ink">{c.button}</span>
              <span className="tnum text-xs font-bold text-muted">{c.buttonSub(standby)}</span>
            </span>
          </Button>
        </m.div>
      ) : (
        <m.div
          key={key}
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.96 }}
          transition={{ duration: 0.2, ease: EASE }}
          className={cn(
            'flex items-center gap-3 rounded-lg py-3 pr-1.5 pl-3',
            peer.status === 'waiting'
              ? 'bg-surface-2 text-ink ring-1 ring-line ring-inset'
              : 'bg-unsure-soft text-unsure-ink ring-2 ring-unsure/45 ring-inset',
          )}
          role="status"
        >
          <span
            className={cn(
              'grid size-12 shrink-0 place-items-center rounded-md',
              peer.status === 'helping'
                ? 'bg-unsure text-white shadow-soft dark:text-canvas'
                : 'bg-surface/90',
            )}
          >
            <Glyph
              name="helper"
              className={cn(
                'size-7',
                peer.status === 'searching' && 'animate-pulse',
                peer.status === 'waiting' && 'text-muted',
              )}
            />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[15px] font-extrabold wrap-anywhere">
              {peer.status === 'helping'
                ? c.coming(peer.helperName ?? '')
                : peer.status === 'searching'
                  ? c.searching
                  : c.waiting}
            </span>
            <span
              className={cn(
                'block text-[13px] leading-snug font-bold',
                peer.status === 'waiting' ? 'text-muted' : 'opacity-85',
              )}
            >
              {peer.status === 'helping'
                ? c.comingSub
                : peer.status === 'searching'
                  ? c.searchingSub
                  : c.waitingSub}
            </span>
            {peer.status === 'waiting' && teacherCallable ? (
              <span className="mt-0.5 block text-[13px] leading-snug font-extrabold text-help-ink">
                {c.waitingTeacher}
              </span>
            ) : null}
          </span>
          <button
            type="button"
            onClick={() => onCall(false)}
            disabled={disabled || sending}
            aria-label={peer.status === 'helping' ? c.thanksAria : c.cancelAria}
            className={cn(
              'grid h-11 min-w-16 shrink-0 place-items-center rounded-md px-3 text-sm font-extrabold transition-colors disabled:opacity-60',
              peer.status === 'helping'
                ? 'bg-surface text-unsure-ink shadow-soft hover:bg-surface-2'
                : 'hover:bg-surface/70',
            )}
          >
            {sending ? (
              <Spinner label={commonCopy.sending} />
            ) : peer.status === 'helping' ? (
              c.thanks
            ) : (
              c.cancel
            )}
          </button>
        </m.div>
      )}
    </AnimatePresence>
  );
}
