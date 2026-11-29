import { cn } from '@/lib/cn';
import { Glyph } from './Glyph';
import type { GlyphName } from './glyphs';

const TONES = {
  brand: 'bg-brand-soft text-brand-ink',
  ok: 'bg-ok-soft text-ok-ink',
  unsure: 'bg-unsure-soft text-unsure-ink',
  help: 'bg-help-soft text-help-ink',
  danger: 'bg-danger-soft text-danger-ink',
  neutral: 'bg-surface-3 text-ink-2',
} as const;

/** Large glyph in a soft circle: the visual anchor of message screens. */
export function HeroIcon({
  name,
  tone = 'brand',
  className,
}: {
  name: GlyphName;
  tone?: keyof typeof TONES;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'mx-auto grid size-20 animate-pop-in place-items-center rounded-full ring-8 ring-current/5',
        TONES[tone],
        className,
      )}
      aria-hidden="true"
    >
      <Glyph name={name} className="size-10" />
    </span>
  );
}
