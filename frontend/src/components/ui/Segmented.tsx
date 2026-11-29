import { cn } from '@/lib/cn';

/** A compact row of mutually exclusive options (toggle buttons with aria-pressed). */
export function Segmented<T extends string | number | null>({
  label,
  options,
  value,
  onChange,
  disabled,
  className,
}: {
  label: string;
  options: readonly { value: T; label: string; title?: string }[];
  value: T;
  onChange: (value: T) => void;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn(
        'flex w-full rounded-md bg-surface p-1 shadow-soft ring-1 ring-line ring-inset sm:inline-flex sm:w-auto',
        className,
      )}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={String(option.value)}
            type="button"
            aria-pressed={selected}
            title={option.title}
            disabled={disabled}
            onClick={() => {
              if (!selected) onChange(option.value);
            }}
            className={cn(
              'tnum h-8 flex-[1_1_auto] rounded-sm px-1.5 text-sm font-extrabold whitespace-nowrap transition-colors disabled:opacity-60 sm:min-w-11 sm:flex-none sm:px-2.5',
              selected
                ? 'bg-brand text-white shadow-soft dark:text-canvas'
                : 'text-muted hover:bg-surface-2 hover:text-ink',
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
