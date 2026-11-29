import { Check } from 'lucide-react';
import { cn } from '@/lib/cn';

const STEPS = ['入室待機', '理解度を選択', '回答そろい待ち', 'ペアで教え合い'] as const;
const MARKS = ['①', '②', '③', '④'] as const;

/** The prototype's 4-step bar. `current` is 1-based; `allDone` marks every step done. */
export function StepBar({
  current,
  allDone = false,
}: {
  current: 1 | 2 | 3 | 4;
  allDone?: boolean;
}) {
  return (
    <ol className="grid grid-cols-4 gap-1.5" aria-label="進み具合">
      {STEPS.map((label, i) => {
        const n = i + 1;
        const active = !allDone && n === current;
        const done = allDone || n < current;
        return (
          <li
            key={label}
            aria-current={active ? 'step' : undefined}
            className={cn(
              'flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-sm px-1 py-1.5 text-center text-[11px] leading-tight font-bold transition-colors duration-(--duration-base) sm:text-xs',
              active && 'bg-brand text-white shadow-soft dark:text-canvas',
              done && 'bg-ok-soft text-ok-ink',
              !active && !done && 'bg-surface-3/70 text-faint',
            )}
          >
            <span className="text-sm" aria-hidden="true">
              {done && !active ? <Check className="size-4" strokeWidth={3} /> : MARKS[i]}
            </span>
            <span>{label}</span>
            <span className="sr-only">{active ? '（いまここ）' : done ? '（完了）' : ''}</span>
          </li>
        );
      })}
    </ol>
  );
}
