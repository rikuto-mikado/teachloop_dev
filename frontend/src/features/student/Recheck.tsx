import { Check } from 'lucide-react';
import { m } from 'motion/react';
import { useState } from 'react';
import { Glyph, MoodFace } from '@/components/icons/Glyph';
import { Spinner } from '@/components/ui/Spinner';
import { cn } from '@/lib/cn';
import { CHOICES, type Choice } from '@/types/protocol';
import { recheckCopy, studentCopy } from './copy';
import { commonCopy } from '@/lib/commonCopy';

const THEME: Record<Choice, string> = {
  ok: 'bg-ok-soft text-ok-ink ring-ok/35 hover:ring-ok focus-visible:ring-ok',
  unsure:
    'bg-unsure-soft text-unsure-ink ring-unsure/35 hover:ring-unsure focus-visible:ring-unsure',
  help: 'bg-help-soft text-help-ink ring-help/35 hover:ring-help focus-visible:ring-help',
};
const SELECTED: Record<Choice, string> = {
  ok: 'ring-4 ring-ok',
  unsure: 'ring-4 ring-unsure',
  help: 'ring-4 ring-help',
};
const CHIP: Record<Choice, string> = {
  ok: 'bg-ok-soft text-ok-ink',
  unsure: 'bg-unsure-soft text-unsure-ink',
  help: 'bg-help-soft text-help-ink',
};

/**
 * もう一回チェック: after the group finished teaching, the student says once more how well
 * they understand. Same three characters as the first answer, so it needs no explanation.
 * Changing the answer is local UI state (like re-choose), the server keeps the latest.
 */
export function Recheck({
  value,
  sending,
  disabled,
  onPick,
  eyebrow,
  context,
}: {
  /** A small label above the question (e.g. 最後の問題 after the class ended). */
  eyebrow?: string;
  /** A line under the heading naming the question. */
  context?: string;
  value: Choice | null;
  sending: Choice | null;
  disabled: boolean;
  onPick: (choice: Choice) => Promise<boolean>;
}) {
  const c = studentCopy.recheck;
  const [editing, setEditing] = useState(false);
  const busy = sending !== null;

  return (
    <m.section
      initial={{ opacity: 0, y: 12, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
      className="rounded-xl bg-surface-2/70 p-4 ring-1 ring-line ring-inset"
      aria-labelledby="recheck-title"
    >
      {value === null || editing ? (
        <>
          {eyebrow ? (
            <p className="mb-1.5 text-center">
              <span className="inline-block rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-extrabold text-brand-ink">
                {eyebrow}
              </span>
            </p>
          ) : null}
          <h2
            id="recheck-title"
            className="flex items-center justify-center gap-2 text-center text-lg font-extrabold text-ink"
          >
            <Glyph name="recheck" className="size-6 shrink-0 text-brand" />
            <span className="text-balance">{c.title}</span>
          </h2>
          {context ? (
            <p className="mt-1 text-center text-sm font-extrabold wrap-anywhere text-ink-2">
              {context}
            </p>
          ) : null}
          <p className="mt-1 text-center text-sm text-muted">{c.sub}</p>
          <div className="mt-3.5 flex flex-col gap-2.5" role="group" aria-label={c.groupLabel}>
            {CHOICES.map((choice) => {
              const isSending = sending === choice;
              const isCurrent = value === choice;
              return (
                <button
                  key={choice}
                  type="button"
                  disabled={busy || disabled}
                  aria-pressed={isCurrent || undefined}
                  onClick={() => {
                    void onPick(choice).then((ok) => {
                      if (ok) setEditing(false);
                    });
                  }}
                  className={cn(
                    'flex min-h-16 w-full items-center gap-3 rounded-lg px-4 py-2.5 text-left shadow-soft ring-2 select-none ring-inset',
                    'transition-[transform,box-shadow,opacity] duration-(--duration-fast) ease-(--ease-out-soft) active:scale-[0.97] active:shadow-press',
                    'focus-visible:outline-none disabled:cursor-not-allowed',
                    THEME[choice],
                    isCurrent && SELECTED[choice],
                    busy && !isSending && 'opacity-50',
                  )}
                >
                  <MoodFace mood={choice} className="size-10 drop-shadow-sm" />
                  <span className="flex min-w-0 flex-col">
                    <span className="text-[17px] leading-tight font-extrabold">
                      {recheckCopy[choice].label}
                    </span>
                    <span className="text-[13px] font-bold opacity-80">
                      {recheckCopy[choice].sub}
                    </span>
                  </span>
                  <span className="ml-auto grid size-6 shrink-0 place-items-center">
                    {isSending ? (
                      <Spinner label={commonCopy.sending} />
                    ) : isCurrent ? (
                      <Check className="size-5" strokeWidth={3} aria-hidden="true" />
                    ) : null}
                  </span>
                </button>
              );
            })}
          </div>
          {editing ? (
            <button
              type="button"
              onClick={() => setEditing(false)}
              disabled={busy}
              className="mt-2 h-11 w-full rounded-md text-sm font-bold text-muted transition-colors hover:bg-surface-3 hover:text-ink"
            >
              {c.cancelChange}
            </button>
          ) : null}
        </>
      ) : (
        <div role="status">
          <div className="flex items-center gap-3">
            <span
              className={cn('grid size-12 shrink-0 place-items-center rounded-full', CHIP[value])}
            >
              <MoodFace mood={value} className="size-9" />
            </span>
            <span className="min-w-0 flex-1">
              <span id="recheck-title" className="block font-extrabold text-ink">
                {c.thanks}
              </span>
              <span className="block text-sm font-bold text-muted">
                {c.yours}
                <span className="text-ink-2">{recheckCopy[value].label}</span>
              </span>
            </span>
          </div>
          <button
            type="button"
            onClick={() => setEditing(true)}
            disabled={disabled}
            className="mt-2.5 h-11 w-full rounded-md text-sm font-extrabold text-brand-ink ring-1 ring-line transition-colors ring-inset hover:bg-brand-soft disabled:opacity-60"
          >
            {c.change}
          </button>
        </div>
      )}
    </m.section>
  );
}
