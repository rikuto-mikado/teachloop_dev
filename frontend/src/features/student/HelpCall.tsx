import { AnimatePresence, m } from 'motion/react';
import { Glyph } from '@/components/icons/Glyph';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';
import { studentCopy } from './copy';
import { commonCopy } from '@/lib/commonCopy';

/**
 * 先生をよぶ: one call per group. Any member can ring or cancel it, and every member
 * sees the same state, so a group never calls twice or wonders whether someone did.
 */
export function HelpCall({
  calling,
  order,
  sending,
  disabled,
  onCall,
}: {
  /** The group has an open call (server state). */
  calling: boolean;
  /** Place in the teacher's queue (1 = next). */
  order: number | null;
  sending: boolean;
  disabled: boolean;
  onCall: (active: boolean) => void;
}) {
  const c = studentCopy.call;
  return (
    <AnimatePresence mode="popLayout" initial={false}>
      {calling ? (
        <m.div
          key="calling"
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.96 }}
          transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className="flex animate-call-glow items-center gap-3 rounded-lg bg-help-soft py-3 pr-1.5 pl-3 text-help-ink outline-[3px] outline-offset-[-3px] outline-help outline-solid"
          role="status"
        >
          {order !== null ? (
            // The place in line, big: "will the teacher come to us soon?" at a glance.
            <span
              className="flex size-12 shrink-0 flex-col items-center justify-center rounded-md bg-help text-white shadow-soft dark:text-canvas"
              role="img"
              aria-label={c.orderAria(order)}
            >
              <span className="tnum text-2xl leading-none font-black">{order}</span>
              <span className="mt-0.5 text-[10px] leading-none font-extrabold">
                {c.orderSuffix(order)}
              </span>
            </span>
          ) : (
            <span className="grid size-12 shrink-0 place-items-center rounded-md bg-surface/90">
              <Glyph name="bell" className="size-7 origin-[50%_20%] animate-bell-ring" />
            </span>
          )}
          <span className="min-w-0 flex-1">
            <span className="block text-[15px] font-extrabold">{c.calling}</span>
            <span className="block text-[13px] leading-snug font-bold opacity-85">
              {order === null ? c.callingSub : order === 1 ? c.next : c.waiting(order - 1)}
            </span>
          </span>
          <button
            type="button"
            onClick={() => onCall(false)}
            disabled={disabled || sending}
            aria-label={c.cancelAria}
            className="grid h-11 min-w-16 shrink-0 place-items-center rounded-md px-3 text-sm font-extrabold transition-colors hover:bg-surface/70 disabled:opacity-60"
          >
            {sending ? <Spinner label={commonCopy.sending} /> : c.cancel}
          </button>
        </m.div>
      ) : (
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
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-help-soft text-help-ink">
                <Glyph name="bell" className="size-5" />
              </span>
            }
          >
            <span className="flex min-w-0 flex-col whitespace-normal">
              <span className="font-extrabold text-ink">{c.button}</span>
              <span className="text-xs font-bold text-muted">{c.buttonSub}</span>
            </span>
          </Button>
        </m.div>
      )}
    </AnimatePresence>
  );
}
