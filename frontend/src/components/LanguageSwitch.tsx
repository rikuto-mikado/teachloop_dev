import { Languages } from 'lucide-react';
import { commonCopy } from '@/lib/commonCopy';
import { cn } from '@/lib/cn';
import { setLang, useLang } from '@/lib/i18n';

/**
 * One tap between 日本語 and English. Shows the language you would switch *to*, written in
 * that language, so someone who can't read the current one still finds it.
 */
export function LanguageSwitch({
  className,
  compact = false,
}: {
  className?: string;
  /** Icon + short code only (tight headers on phones). */
  compact?: boolean;
}) {
  const lang = useLang();
  const next = lang === 'ja' ? 'en' : 'ja';
  return (
    <button
      type="button"
      onClick={() => setLang(next)}
      lang={next}
      aria-label={commonCopy.language.aria}
      title={commonCopy.language.aria}
      className={cn(
        'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-surface/80 pr-3 pl-2.5 text-sm font-bold text-ink-2 shadow-soft ring-1 ring-line backdrop-blur-sm transition-colors ring-inset hover:bg-surface hover:text-ink hover:ring-line-strong',
        compact && 'pr-2.5 pl-2',
        className,
      )}
    >
      <Languages className="size-4 text-muted" aria-hidden="true" />
      <span className={cn(compact && 'tnum text-xs tracking-wide')}>
        {compact ? commonCopy.language.switchToShort : commonCopy.language.switchTo}
      </span>
    </button>
  );
}
