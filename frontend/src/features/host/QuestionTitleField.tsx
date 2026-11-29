import { CircleAlert, Eye, Hash } from 'lucide-react';
import { useEffect, useId, useRef, type Ref } from 'react';
import { cn } from '@/lib/cn';
import { TITLE_MAX_LEN } from '@/types/protocol';
import { hostCopy } from './copy';

/**
 * Required question-title field. It always answers "what happens next" underneath:
 * an error when the teacher tried to continue without a title, a live preview of what
 * students will see once something is typed, or a one-tap 「第N問」 fill when empty.
 */
export function QuestionTitleField({
  id,
  label,
  value,
  onChange,
  questionNumber,
  error,
  shakeKey,
  inputRef,
  cleaned,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** The number of the question this title is for (for the 「第N問」 shortcut). */
  questionNumber: number;
  error: string | null;
  /** Bumped on every blocked attempt to replay the shake animation. */
  shakeKey: number;
  inputRef: Ref<HTMLInputElement>;
  cleaned: string;
}) {
  const c = hostCopy.control;
  const statusId = useId();
  const wrapperRef = useRef<HTMLDivElement | null>(null);

  // Replay a short shake on every blocked attempt without remounting the input (which
  // would drop focus). Skipped under reduced motion.
  useEffect(() => {
    const el = wrapperRef.current;
    if (shakeKey === 0 || !el || typeof el.animate !== 'function') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    el.animate(
      [0, -8, 7, -5, 3, 0].map((x) => ({ transform: `translateX(${x}px)` })),
      { duration: 420, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
    );
  }, [shakeKey]);
  // UTF-16 length, the same unit the input's maxLength enforces.
  const length = value.length;

  return (
    <div className="flex min-w-0 flex-1 flex-col lg:max-w-xl">
      <div className="mb-1.5 flex items-center justify-between gap-3 px-0.5">
        <label htmlFor={id} className="flex items-center gap-2 text-sm font-extrabold text-ink-2">
          {label}
          <span className="rounded-full bg-danger-soft px-2 py-0.5 text-[11px] leading-none font-extrabold text-danger-ink">
            {c.required}
          </span>
        </label>
        <span
          className={cn(
            'tnum text-xs font-bold transition-colors',
            length >= TITLE_MAX_LEN ? 'text-help-ink' : 'text-faint',
          )}
          aria-hidden="true"
        >
          {length} / {TITLE_MAX_LEN}
        </span>
      </div>

      <div ref={wrapperRef}>
        <input
          ref={inputRef}
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={c.placeholder}
          maxLength={TITLE_MAX_LEN}
          autoComplete="off"
          enterKeyHint="go"
          required
          aria-required="true"
          aria-invalid={error ? true : undefined}
          aria-describedby={statusId}
          className={cn(
            'h-16 w-full rounded-md bg-surface px-4 text-lg font-bold text-ink shadow-soft ring-2 outline-none ring-inset placeholder:font-medium placeholder:text-faint',
            'transition-[box-shadow,background-color] duration-(--duration-fast) focus-visible:outline-none',
            error
              ? 'bg-danger-soft/40 ring-danger focus:ring-danger'
              : cleaned
                ? 'ring-ok/60 focus:ring-brand'
                : 'ring-line focus:ring-brand',
          )}
        />
      </div>

      <div
        id={statusId}
        className="mt-2 flex min-h-8 flex-wrap items-center gap-x-3 gap-y-1.5 px-0.5 text-sm"
      >
        {error ? (
          <p role="alert" className="flex items-center gap-1.5 font-bold text-danger">
            <CircleAlert className="size-4 shrink-0" aria-hidden="true" />
            {error}
          </p>
        ) : cleaned ? (
          <p className="flex min-w-0 items-center gap-1.5 text-muted" aria-live="polite">
            <Eye className="size-4 shrink-0" aria-hidden="true" />
            <span className="min-w-0 truncate">{c.preview(cleaned)}</span>
          </p>
        ) : null}
        {!cleaned ? (
          <>
            <button
              type="button"
              onClick={() => onChange(`第${questionNumber}問`)}
              className="inline-flex h-8 items-center gap-1 rounded-full bg-surface-2 px-3 text-sm font-bold text-ink-2 ring-1 ring-line transition-colors ring-inset hover:bg-brand-soft hover:text-brand-ink"
            >
              <Hash className="size-3.5" aria-hidden="true" />
              {c.quickFill(questionNumber)}
            </button>
            {!error ? <span className="text-xs text-faint">{c.quickFillHint}</span> : null}
          </>
        ) : null}
      </div>
    </div>
  );
}
