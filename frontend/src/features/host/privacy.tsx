import { useContext, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { PrivacyContext } from './privacy-context';

/** A student name that is blurred in privacy (projector) mode. */
export function PrivateName({ children, className }: { children: ReactNode; className?: string }) {
  const hidden = useContext(PrivacyContext);
  return (
    <span
      className={cn(
        'transition-[filter] duration-(--duration-base)',
        hidden && 'blur-[7px] select-none',
        className,
      )}
      aria-hidden={hidden || undefined}
    >
      {children}
    </span>
  );
}

/**
 * A name that is masked until revealed (the summary's per-student table). The real name
 * stays in place, faded and blurred, under a neutral bar of the same width on every row:
 * neither the name nor its length shows, and revealing it never moves the table.
 * Printing always shows the real name (`print:`), whatever the screen shows.
 */
export function MaskedName({
  name,
  masked,
  hiddenLabel,
}: {
  name: string;
  masked: boolean;
  /** Read out instead of the name while it is masked. */
  hiddenLabel: string;
}) {
  return (
    <span className="relative block">
      <span
        aria-hidden={masked || undefined}
        data-masked={masked || undefined}
        className={cn(
          'block truncate transition-[filter,opacity] duration-(--duration-slow) ease-(--ease-out-soft)',
          masked && 'opacity-0 blur-sm select-none',
          'print:opacity-100 print:blur-none print:filter-none print:select-auto',
        )}
      >
        {name}
      </span>
      <span
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute inset-y-0 left-0 flex w-full max-w-20 origin-left items-center transition-[opacity,scale] duration-(--duration-slow) ease-(--ease-out-soft) print:hidden',
          masked ? 'opacity-100' : 'scale-x-50 opacity-0',
        )}
      >
        <span className="h-2.5 w-full rounded-full bg-surface-3 ring-1 ring-line ring-inset" />
      </span>
      {masked ? <span className="sr-only print:hidden">{hiddenLabel}</span> : null}
    </span>
  );
}
