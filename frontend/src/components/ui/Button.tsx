import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { sound } from '@/lib/sound';
import { Spinner } from './Spinner';
import { commonCopy } from '@/lib/commonCopy';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'danger-soft' | 'ok' | 'dark';
type Size = 'sm' | 'md' | 'lg' | 'xl';

const VARIANTS: Record<Variant, string> = {
  primary:
    'bg-brand text-white shadow-soft hover:bg-brand-strong dark:text-canvas disabled:bg-brand/50',
  secondary:
    'bg-surface text-ink-2 ring-1 ring-line-strong ring-inset shadow-soft hover:bg-surface-2 hover:text-ink',
  ghost: 'bg-transparent text-ink-2 hover:bg-surface-2 hover:text-ink',
  danger: 'bg-danger text-white shadow-soft hover:bg-danger-strong dark:text-canvas',
  'danger-soft': 'bg-danger-soft text-danger-ink hover:bg-danger/15',
  ok: 'bg-ok text-white shadow-soft hover:bg-ok-strong dark:text-canvas',
  dark: 'bg-ink text-canvas shadow-soft hover:bg-ink-2',
};

const SIZES: Record<Size, string> = {
  sm: 'h-9 gap-1.5 rounded-sm px-3 text-sm',
  md: 'h-11 gap-2 rounded-md px-4 text-[15px]',
  lg: 'h-14 gap-2.5 rounded-md px-6 text-base',
  xl: 'h-16 gap-3 rounded-lg px-7 text-lg',
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  icon?: ReactNode;
  block?: boolean;
  /** No tap sound (secondary / ghost buttons are silent by default). */
  silent?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = 'primary',
    size = 'md',
    loading = false,
    icon,
    block,
    className,
    children,
    disabled,
    type = 'button',
    silent,
    onPointerDown,
    ...rest
  },
  ref,
) {
  // A soft tick on the main actions makes every press feel answered.
  const audible = !silent && (variant === 'primary' || variant === 'ok' || variant === 'dark');
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      onPointerDown={(e) => {
        if (audible && !disabled && !loading) sound.play('tap');
        onPointerDown?.(e);
      }}
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center font-bold whitespace-nowrap select-none',
        'transition-[background-color,color,box-shadow,transform,opacity] duration-(--duration-fast) ease-(--ease-out-soft)',
        'active:scale-[0.98] active:shadow-press disabled:cursor-not-allowed disabled:opacity-60 disabled:active:scale-100',
        VARIANTS[variant],
        SIZES[size],
        block && 'w-full',
        className,
      )}
      {...rest}
    >
      {/* min-w-0 + max-w-full let a `truncate` label inside shrink with a constrained button
          (an inline-flex box otherwise sizes to its content and spills out); icons never squash. */}
      <span
        className={cn(
          'inline-flex max-w-full min-w-0 items-center gap-[inherit] [&>svg]:shrink-0',
          loading && 'invisible',
        )}
      >
        {icon}
        {children}
      </span>
      {loading ? (
        <span className="absolute inset-0 grid place-items-center">
          <Spinner label={commonCopy.sending} />
        </span>
      ) : null}
    </button>
  );
});
