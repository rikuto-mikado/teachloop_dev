import { useId, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { Spinner } from './Spinner';
import { commonCopy } from '@/lib/commonCopy';

/** Accessible on/off switch (role="switch") with a label and optional description. */
export function Switch({
  checked,
  onChange,
  label,
  description,
  icon,
  loading,
  disabled,
  size = 'md',
  className,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: ReactNode;
  description?: ReactNode;
  icon?: ReactNode;
  loading?: boolean;
  disabled?: boolean;
  size?: 'sm' | 'md';
  className?: string;
}) {
  const labelId = useId();
  const descId = useId();
  return (
    <div className={cn('flex items-start gap-3', className)}>
      {icon ? <span className="mt-0.5 shrink-0">{icon}</span> : null}
      <div className="min-w-0 flex-1">
        <span
          id={labelId}
          className={cn('block font-extrabold text-ink', size === 'sm' ? 'text-sm' : 'text-[15px]')}
        >
          {label}
        </span>
        {description ? (
          <span id={descId} className="mt-1 block text-sm leading-relaxed text-muted">
            {description}
          </span>
        ) : null}
      </div>
      <SwitchButton
        checked={checked}
        onChange={onChange}
        labelledBy={labelId}
        describedBy={description ? descId : undefined}
        loading={loading}
        disabled={disabled}
        size={size}
      />
    </div>
  );
}

/** The bare switch control, for rows that lay out their own label. */
export function SwitchButton({
  checked,
  onChange,
  labelledBy,
  describedBy,
  label,
  loading,
  disabled,
  size = 'md',
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  labelledBy?: string;
  describedBy?: string;
  /** Accessible name when there is no visible label to point at. */
  label?: string;
  loading?: boolean;
  disabled?: boolean;
  size?: 'sm' | 'md';
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-labelledby={labelledBy}
      aria-label={label}
      aria-describedby={describedBy}
      aria-busy={loading || undefined}
      disabled={disabled || loading}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative inline-flex shrink-0 items-center rounded-full p-0.5 transition-colors duration-(--duration-base) ease-(--ease-out-soft) disabled:cursor-not-allowed disabled:opacity-60',
        size === 'sm' ? 'h-6 w-11' : 'h-7 w-[3.25rem]',
        checked ? 'bg-ok' : 'bg-line-strong',
      )}
    >
      <span
        className={cn(
          'grid place-items-center rounded-full bg-white shadow-soft transition-transform duration-(--duration-base) ease-(--ease-out-soft)',
          size === 'sm' ? 'size-5' : 'size-6',
          checked && (size === 'sm' ? 'translate-x-5' : 'translate-x-6'),
        )}
      >
        {loading ? <Spinner className="text-[10px] text-muted" /> : null}
      </span>
      <span className="sr-only">{checked ? commonCopy.on : commonCopy.off}</span>
    </button>
  );
}
