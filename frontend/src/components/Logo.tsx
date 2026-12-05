import { cn } from '@/lib/cn';

/**
 * The mark: a brand tile holding two opposing arcs + dots, a loop of teaching and learning.
 * (The loader frees the arcs from the tile as the Orbital Loop: PageSpinner.)
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={cn('size-8', className)} aria-hidden="true">
      <rect width="64" height="64" rx="16" fill="var(--brand)" />
      <g>
        <path
          d="M20 34a12 12 0 0 1 20.5-8.5"
          fill="none"
          stroke="#fff"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <path
          d="M44 30a12 12 0 0 1-20.5 8.5"
          fill="none"
          stroke="#a5f3c4"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <circle cx="41" cy="22" r="4" fill="#fff" />
        <circle cx="23" cy="42" r="4" fill="#a5f3c4" />
      </g>
    </svg>
  );
}

/**
 * "TeachLoop.com" wordmark. The ".com" is a smaller, lighter suffix in the logo's own
 * indigo → mint gradient, so it reads as part of the brand rather than a URL.
 */
export function Wordmark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'inline-block font-extrabold tracking-tight whitespace-nowrap text-ink',
        className,
      )}
    >
      TeachLoop
      <span className="ml-[0.06em] bg-linear-to-r from-brand to-ok bg-clip-text text-[0.78em] font-bold tracking-normal text-transparent">
        .com
      </span>
    </span>
  );
}

export function Logo({ className, size = 'md' }: { className?: string; size?: 'sm' | 'md' }) {
  return (
    <span className={cn('inline-flex items-center gap-2', className)}>
      <LogoMark className={size === 'sm' ? 'size-6' : undefined} />
      <Wordmark className={size === 'sm' ? 'text-base' : 'text-lg'} />
    </span>
  );
}
