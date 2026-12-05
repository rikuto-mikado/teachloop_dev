import { Check, Monitor, Moon, Sun, type LucideIcon } from 'lucide-react';
import { Popover } from '@/components/ui/Popover';
import { commonCopy } from '@/lib/commonCopy';
import { cn } from '@/lib/cn';
import { setTheme, useTheme, type ThemeChoice } from '@/lib/theme';

const ICON: Record<ThemeChoice, LucideIcon> = { system: Monitor, light: Sun, dark: Moon };
const ORDER: readonly ThemeChoice[] = ['system', 'light', 'dark'];

/** Light / dark / match the device: a round button that opens three choices. */
export function ThemeSwitch({ className }: { className?: string }) {
  const theme = useTheme();
  const t = commonCopy.theme;
  const Current = ICON[theme];
  return (
    <Popover
      label={t.label}
      width={272}
      trigger={(props) => (
        <button
          type="button"
          {...props}
          aria-label={t.aria(t.names[theme])}
          title={t.aria(t.names[theme])}
          className={cn(
            'grid size-9 shrink-0 place-items-center rounded-full bg-surface/80 text-ink-2 shadow-soft ring-1 ring-line backdrop-blur-sm ring-inset',
            'transition-[background-color,color,box-shadow,transform] duration-(--duration-fast) ease-(--ease-out-soft) hover:bg-surface hover:text-ink hover:ring-line-strong active:scale-95',
            className,
          )}
        >
          <Current className="size-4" aria-hidden="true" />
        </button>
      )}
    >
      {(close) => (
        <>
          <p className="px-1.5 pt-0.5 pb-1.5 text-xs font-extrabold text-muted">{t.label}</p>
          <div className="flex flex-col gap-0.5" role="radiogroup" aria-label={t.label}>
            {ORDER.map((choice) => {
              const Icon = ICON[choice];
              const selected = theme === choice;
              return (
                <button
                  key={choice}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => {
                    setTheme(choice);
                    close();
                  }}
                  className={cn(
                    'flex min-h-11 items-center gap-2.5 rounded-md px-2.5 text-left text-sm font-bold transition-colors',
                    selected
                      ? 'bg-brand-soft text-brand-ink'
                      : 'text-ink-2 hover:bg-surface-2 hover:text-ink',
                  )}
                >
                  <Icon className="size-4 shrink-0" aria-hidden="true" />
                  <span className="flex min-w-0 flex-1 flex-col leading-tight">
                    {t.names[choice]}
                    {choice === 'system' ? (
                      <span className="text-[11px] font-medium text-muted">{t.systemNote}</span>
                    ) : null}
                  </span>
                  {selected ? <Check className="size-4 shrink-0" aria-hidden="true" /> : null}
                </button>
              );
            })}
          </div>
          <p className="mt-2 border-t border-line px-1.5 pt-2 text-[11px] leading-snug text-muted">
            {t.projectorHint}
          </p>
        </>
      )}
    </Popover>
  );
}
