import { m } from 'motion/react';
import { Glyph } from '@/components/icons/Glyph';
import { Spinner } from '@/components/ui/Spinner';
import { cn } from '@/lib/cn';
import { commonCopy } from '@/lib/commonCopy';
import { studentCopy } from './copy';

/**
 * 教え合い完了 is unanimous (SPEC.md §5.1): every member taps it, then the group is done.
 * These pieces show that progress calmly — who has tapped, how many are left — so a partner
 * notices and nobody waits for a tap that was forgotten.
 */

/** Up to this many members the progress is one dot per person; above, a thin bar. */
const MAX_DOTS = 6;

/** A partner's check-off, at the end of their name card (same size in both states). */
export function PartnerCheck({ checked }: { checked: boolean }) {
  const c = studentCopy.match.check;
  return checked ? (
    <span
      className="inline-flex h-8 shrink-0 animate-pop-in items-center gap-1 rounded-full bg-ok-soft pr-2.5 pl-1.5 text-xs font-extrabold whitespace-nowrap text-ok-ink"
      role="img"
      aria-label={c.partnerChecked}
    >
      <Glyph name="check" className="size-5" />
      <span aria-hidden="true">{c.partnerChecked}</span>
    </span>
  ) : (
    <span
      className="grid size-8 shrink-0 place-items-center rounded-full border-2 border-dashed border-line-strong"
      role="img"
      aria-label={c.partnerPending}
    >
      <span className="size-1.5 rounded-full bg-faint" />
    </span>
  );
}

/** Dots (small groups) or a bar (the class-wide group): how many of the group checked off. */
function ProgressMarks({ checked, total }: { checked: number; total: number }) {
  if (total <= MAX_DOTS) {
    return (
      <span className="flex items-center gap-1" aria-hidden="true">
        {Array.from({ length: total }, (_, i) => (
          <span
            key={i}
            className={cn(
              'size-2.5 rounded-full transition-colors duration-(--duration-base)',
              i < checked ? 'bg-ok' : 'bg-line-strong',
            )}
          />
        ))}
      </span>
    );
  }
  return (
    <span className="h-1.5 w-16 overflow-hidden rounded-full bg-line" aria-hidden="true">
      <span
        className="block h-full rounded-full bg-ok transition-[width] duration-(--duration-slow)"
        style={{ width: `${total > 0 ? Math.min(100, (checked / total) * 100) : 0}%` }}
      />
    </span>
  );
}

/** Above the 教え合い完了 button: "everyone taps this" made visible before anyone has. */
export function CheckProgress({
  checked,
  total,
  classWide,
}: {
  checked: number;
  total: number;
  /** The class-wide group: each check-off is individual (no waiting on classmates). */
  classWide: boolean;
}) {
  const c = studentCopy.match.check;
  return (
    <p
      className="tnum flex items-center justify-center gap-2 text-sm font-bold text-muted"
      aria-live="polite"
    >
      <ProgressMarks checked={checked} total={total} />
      {classWide ? c.classProgress(checked, total) : c.progress(checked, total)}
    </p>
  );
}

/** Checked off, waiting for partners: progress, how many are left, and a quiet undo. */
export function CheckWaiting({
  checked,
  total,
  sending,
  disabled,
  onUndo,
}: {
  checked: number;
  total: number;
  sending: boolean;
  disabled: boolean;
  onUndo: () => void;
}) {
  const c = studentCopy.match.check;
  const left = Math.max(total - checked, 1);
  return (
    <m.div
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
      className="rounded-lg bg-surface px-4 pt-3.5 pb-2 shadow-soft ring-1 ring-line ring-inset"
    >
      <div className="flex items-center gap-3" role="status">
        <span className="grid size-12 shrink-0 place-items-center rounded-md bg-ok-soft text-ok-ink">
          <Glyph name="check" className="size-7" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-extrabold text-ink">{c.waiting}</span>
          <span className="block text-[13px] leading-snug font-bold text-pretty text-muted">
            {c.waitingSub(left)}
          </span>
        </span>
      </div>
      <div className="mt-2 flex min-h-11 items-center gap-2 border-t border-line/70 pt-1.5">
        {/* The card says what is counted; here just the count, on one line beside undo. */}
        <span
          className="tnum flex min-w-0 flex-1 items-center gap-2 text-sm font-bold whitespace-nowrap text-ink-2"
          aria-label={c.progress(checked, total)}
          role="img"
        >
          <ProgressMarks checked={checked} total={total} />
          <span aria-hidden="true">{c.progressShort(checked, total)}</span>
        </span>
        <button
          type="button"
          onClick={onUndo}
          disabled={disabled || sending}
          className="grid h-11 min-w-16 shrink-0 place-items-center rounded-md px-3 text-sm font-extrabold text-muted transition-colors hover:bg-surface-2 hover:text-ink disabled:opacity-60"
        >
          {sending ? <Spinner label={commonCopy.sending} /> : c.undo}
        </button>
      </div>
    </m.div>
  );
}
