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
    <div className="flex flex-1 flex-col">
      <h1 className="text-center text-2xl font-extrabold tracking-tight text-balance">{title}</h1>
      <p className="mt-2 text-center text-[15px] leading-relaxed text-muted">
        {c.sub[0]}
        <br />
        {c.sub[1]}
      </p>

      <div className="mt-7">
        <div className="mb-2 flex items-baseline justify-between text-sm font-bold">
          <span className="text-muted">{c.progressLabel}</span>
          <span className="tnum text-ink" aria-live="polite">
            {c.progress(answered, total)}
          </span>
        </div>
        <div
          className="h-3.5 overflow-hidden rounded-full bg-surface-3"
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
          CHIP[myAnswer],
        )}
      >
        <MoodFace mood={myAnswer} className="size-7" />
        <span>
          {c.myChoicePrefix}
          {choiceCopy[myAnswer].selected}
        </span>
      </p>

      <div className="mt-auto pt-8">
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
