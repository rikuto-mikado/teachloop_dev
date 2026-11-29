import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

export function Card({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('rounded-xl bg-surface shadow-card ring-1 ring-line/70', className)}
      {...rest}
    />
  );
}

export function SectionTitle({ className, ...rest }: HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h2
      className={cn(
        'flex items-center gap-2 text-lg font-extrabold tracking-tight text-ink',
        className,
      )}
      {...rest}
    />
  );
}
