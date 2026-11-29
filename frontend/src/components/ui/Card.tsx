import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

/**
 * `solid` for content people read closely (tables, stats); `glass` for containers and
 * chrome (frosted, see `.glass` in index.css) — the items inside stay solid.
 */
export function Card({
  className,
  variant = 'solid',
  ...rest
}: HTMLAttributes<HTMLDivElement> & { variant?: 'solid' | 'glass' }) {
  return (
    <div
      className={cn(
        'rounded-xl',
        variant === 'glass' ? 'glass' : 'bg-surface shadow-card ring-1 ring-line/70',
        className,
      )}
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
