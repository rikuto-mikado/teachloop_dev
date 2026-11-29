import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/cn';

/** A small native select styled like the app's chips (keyboard and screen-reader ready). */
export function CompactSelect({
  label,
  value,
  options,
  onChange,
  disabled,
  large,
}: {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
  disabled?: boolean;
  /** As the row's main control (taller, like the switches). */
  large?: boolean;
}) {
  return (
    <span className="relative inline-flex">
      <select
        aria-label={label}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className={cn(
          'tnum appearance-none rounded-sm bg-surface pr-7 font-extrabold text-ink shadow-soft ring-1 ring-line-strong transition-colors ring-inset hover:bg-surface-2 focus:ring-2 focus:ring-brand disabled:opacity-60',
          large ? 'h-9 pl-3 text-sm' : 'h-6 pl-2 text-xs',
        )}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown
        className={cn(
          'pointer-events-none absolute top-1/2 -translate-y-1/2 text-muted',
          large ? 'right-2 size-4' : 'right-1.5 size-3.5',
        )}
        aria-hidden="true"
      />
    </span>
  );
}
