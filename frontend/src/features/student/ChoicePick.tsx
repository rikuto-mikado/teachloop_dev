import { Check } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';
import { MoodFace } from '@/components/icons/Glyph';
import { cn } from '@/lib/cn';
import { CHOICES, type Choice } from '@/types/protocol';
import { choiceCopy, studentCopy } from './copy';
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

export function ChoicePick({
  title,
  current,
  sending,
  disabled,
  onPick,
  onCancel,
}: {
  title: string;
  /** The current answer, outlined while re-choosing. */
  current: Choice | null;
  /** What is being sent (any action dims the cards; a choice also shows its spinner). */
  sending: string | null;
  disabled: boolean;
  onPick: (choice: Choice) => void;
  onCancel?: () => void;
}) {
  const c = studentCopy.choose;
  const busy = sending !== null;
  return (
    // Wide screens: three tall cards side by side, centred in the card (same buttons).
    <div className="flex flex-1 flex-col md:justify-center">
      <h1 className="text-center text-2xl font-extrabold tracking-tight text-balance md:text-3xl xl:text-4xl">
        {title}
      </h1>
      <p className="mt-2 text-center text-[15px] leading-relaxed text-muted md:text-base">
        {c.sub[0]}
        <br />
        {c.sub[1]}
      </p>
      <div
        className="mt-6 flex flex-col gap-3 md:mx-auto md:mt-8 md:grid md:w-full md:max-w-4xl md:grid-cols-3 md:gap-4 lg:gap-6 xl:mt-10 xl:max-w-5xl xl:gap-8"
        role="group"
        aria-label={studentCopy.misc.choices}
      >
        {CHOICES.map((choice) => {
          const copy = choiceCopy[choice];
          const isSending = sending === choice;
          const isCurrent = current === choice;
          return (
            <button
              key={choice}
              type="button"
              onClick={() => onPick(choice)}
              disabled={busy || disabled}
              aria-pressed={isCurrent || undefined}
              className={cn(
                'relative flex min-h-[5.5rem] w-full items-center gap-4 rounded-lg px-5 py-4 text-left ring-2 select-none ring-inset',
                'md:min-h-64 md:flex-col md:justify-center md:gap-5 md:rounded-xl md:px-5 md:py-8 md:text-center xl:min-h-72',
                'transition-[transform,box-shadow,opacity] duration-(--duration-fast) ease-(--ease-out-soft) active:scale-[0.97] active:shadow-press',
                // A mouse gets a gentle lift; touch keeps the press-in only.
                'md:[@media(hover:hover)]:enabled:hover:-translate-y-1 md:[@media(hover:hover)]:enabled:hover:shadow-pop',
                'shadow-soft focus-visible:outline-none disabled:cursor-not-allowed',
                THEME[choice],
                isCurrent && SELECTED[choice],
                busy && !isSending && 'opacity-50',
              )}
            >
              <MoodFace mood={choice} className="size-14 drop-shadow-sm md:size-24 lg:size-28" />
              <span className="flex flex-col md:items-center">
                <span className="text-xl font-extrabold md:text-2xl">{copy.label}</span>
                <span className="mt-0.5 text-sm font-bold text-balance opacity-80 md:mt-1.5 md:text-[15px]">
                  {copy.sub}
                </span>
              </span>
              <span className="ml-auto grid size-7 place-items-center md:absolute md:top-3.5 md:right-3.5 md:ml-0">
                {isSending ? (
                  <Spinner className="text-xl" label={commonCopy.sending} />
                ) : isCurrent ? (
                  <Check className="size-6" strokeWidth={3} aria-hidden="true" />
                ) : null}
              </span>
            </button>
          );
        })}
      </div>
      {onCancel ? (
        <Button
          variant="ghost"
          block
          className="mt-4 md:mx-auto md:mt-6 md:w-auto md:min-w-72"
          onClick={onCancel}
          disabled={busy}
        >
          {c.cancelRechoose}
        </Button>
      ) : null}
    </div>
  );
}
