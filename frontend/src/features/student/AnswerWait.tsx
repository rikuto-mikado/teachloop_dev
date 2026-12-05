import { Button } from '@/components/ui/Button';
import { Glyph, MoodFace } from '@/components/icons/Glyph';
import { cn } from '@/lib/cn';
import type { Choice } from '@/types/protocol';
import { choiceCopy, studentCopy } from './copy';
import { progressTotal } from './logic';

const CHIP: Record<Choice, string> = {
  ok: 'bg-ok-soft text-ok-ink',
  unsure: 'bg-unsure-soft text-unsure-ink',
  help: 'bg-help-soft text-help-ink',
};

export function AnswerWait({
  title,
  answered,
  joined,
  myAnswer,
  onRechoose,
}: {
  title: string;
  answered: number;
  joined: number;
  myAnswer: Choice;
  onRechoose: () => void;
}) {
  const c = studentCopy.wait;
  const total = progressTotal({ totalJoined: joined, totalAnswered: answered });
  const pct = Math.round((answered / total) * 100);
  return (
    // Wide screens: the class's progress and your answer as two calm cards side by side.
    <div className="flex flex-1 flex-col md:mx-auto md:w-full md:max-w-3xl md:justify-center xl:max-w-4xl">
      <h1 className="text-center text-2xl font-extrabold tracking-tight text-balance md:text-3xl xl:text-4xl">
        {title}
      </h1>
      <p className="mt-2 text-center text-[15px] leading-relaxed text-muted md:text-base">
        {c.sub[0]}
        <br />
        {c.sub[1]}
      </p>

      <div className="md:mt-8 md:grid md:grid-cols-2 md:gap-5">
        <div className="mt-7 md:mt-0 md:flex md:flex-col md:justify-center md:rounded-xl md:bg-surface md:p-6 md:shadow-card md:ring-1 md:ring-line/70">
          <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-3 text-sm font-bold md:mb-4 md:text-base">
            <span className="text-muted">{c.progressLabel}</span>
            <span className="tnum text-ink md:text-xl md:font-extrabold" aria-live="polite">
              {c.progress(answered, total)}
            </span>
          </div>
          <div
            className="h-3.5 overflow-hidden rounded-full bg-surface-3 md:h-4"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={total}
            aria-valuenow={answered}
            aria-label={c.progressLabel}
          >
            <div
              className="h-full rounded-full bg-gradient-to-r from-unsure to-ok transition-[width] duration-500 ease-(--ease-out-soft)"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        <p
          className={cn(
            'mt-6 flex items-center justify-center gap-2 rounded-lg px-4 py-3.5 text-center text-[15px] font-extrabold',
            'md:mt-0 md:flex-col md:gap-3 md:rounded-xl md:px-6 md:py-7 md:text-lg',
            CHIP[myAnswer],
          )}
        >
          <MoodFace mood={myAnswer} className="size-7 md:size-20" />
          <span className="text-balance">
            {c.myChoicePrefix}
            {choiceCopy[myAnswer].selected}
          </span>
        </p>
      </div>

      <div className="mt-auto pt-8 md:mx-auto md:mt-8 md:w-full md:max-w-sm md:pt-0">
        <Button
          variant="secondary"
          block
          onClick={onRechoose}
          icon={<Glyph name="pencil" className="size-5" />}
        >
          {c.rechoose}
        </Button>
        <p className="mt-3 text-center text-xs text-muted">{c.note}</p>
      </div>
    </div>
  );
}
