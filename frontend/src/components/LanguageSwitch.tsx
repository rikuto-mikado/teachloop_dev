import { Languages } from 'lucide-react';
import { commonCopy } from '@/lib/commonCopy';
import { cn } from '@/lib/cn';
import { setLang, useLang } from '@/lib/i18n';

/**
 * One tap between 日本語 and English: a round pill the same height, ring and glass as
 * `ThemeSwitch`, so the two read as one pair in every header. Shows the code of the language
 * you would switch *to* ("EN" / "JA"); the full name (in both languages) is in the label and
 * tooltip, so someone who can't read the current language still finds it.
 */
export function LanguageSwitch({ className }: { className?: string }) {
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
        'group inline-flex h-9 shrink-0 items-center justify-center gap-1 rounded-full bg-surface/80 pr-2.5 pl-2 text-xs font-extrabold tracking-wide text-ink-2 shadow-soft ring-1 ring-line backdrop-blur-sm ring-inset',
        // Narrow phones: a circle the size of ThemeSwitch beside it, the code alone inside.
        'max-[399px]:aspect-square max-[399px]:px-0',
        'transition-[background-color,color,box-shadow,transform] duration-(--duration-fast) ease-(--ease-out-soft) hover:bg-surface hover:text-ink hover:ring-line-strong active:scale-95',
        className,
      )}
    >
      <Languages
        className="size-3.5 text-muted transition-colors group-hover:text-ink-2 max-[399px]:hidden"
        aria-hidden="true"
      />
      {/* Same width for EN and JA: the pill never nudges its neighbours on a switch. */}
      <span className="w-[1.4em] text-center">{commonCopy.language.switchToShort}</span>
    </button>
  );
}
