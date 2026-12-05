import type { CSSProperties, ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { useLang } from '@/lib/i18n';
import { guideCopy, type GuideFigure as Figure } from './copy';
import { shotUrl } from './guideConfig';
import { SHOTS, type ShotKind, type ShotMeta, type ShotName } from './shots';

/** The number badge shared by the picture and its legend, so the two read as one. */
function PinBadge({ n, className }: { n: number; className?: string }) {
  return (
    <span
      className={cn(
        'tnum grid size-6 shrink-0 place-items-center rounded-full bg-brand text-xs font-extrabold text-white shadow-soft ring-2 ring-white dark:text-canvas dark:ring-surface print:shadow-none',
        className,
      )}
      aria-hidden="true"
    >
      {n}
    </span>
  );
}

/** Browser window, phone or a plain card — the frame tells the reader which device it is. */
function Frame({ kind, children }: { kind: ShotKind; children: ReactNode }) {
  if (kind === 'phone') {
    return (
      <div className="rounded-[1.75rem] bg-ink p-[5px] shadow-card ring-1 ring-line dark:bg-surface-3 print:shadow-none">
        <div className="overflow-hidden rounded-[1.45rem] bg-canvas">{children}</div>
      </div>
    );
  }
  if (kind === 'crop') {
    return (
      <div className="overflow-hidden rounded-lg bg-canvas shadow-card ring-1 ring-line print:shadow-none">
        {children}
      </div>
    );
  }
  return (
    <div className="overflow-hidden rounded-lg bg-surface shadow-card ring-1 ring-line print:shadow-none">
      <div className="flex h-6 items-center gap-1.5 border-b border-line bg-surface-2 px-3 sm:h-7">
        {['bg-mark-red', 'bg-mark-yellow', 'bg-mark-green'].map((c) => (
          <span key={c} className={cn('size-2 rounded-full opacity-70 sm:size-2.5', c)} />
        ))}
        <span className="mx-auto h-3.5 w-2/5 max-w-60 rounded-full bg-surface ring-1 ring-line sm:h-4" />
      </div>
      {children}
    </div>
  );
}

/**
 * A screenshot with numbered callouts: each callout rings the element it explains (boxes
 * measured on the live page when the shot was taken) and the legend below repeats the
 * numbers with words — the picture never has to be read alone.
 */
export function GuideFigure({
  figure,
  number,
  eager = false,
  className,
  style,
}: {
  figure: Figure;
  number: number;
  eager?: boolean;
  className?: string;
  style?: CSSProperties;
}) {
  const lang = useLang();
  const c = guideCopy;
  const meta: ShotMeta = SHOTS[lang][figure.shot];
  const pins = (figure.pins ?? []).flatMap((p) => {
    const box = meta.pins[p.key];
    return box ? [{ ...p, box }] : [];
  });
  // Height follows the shot's own aspect ratio, reserved before the image arrives.
  const ratio: CSSProperties = { aspectRatio: `${meta.w} / ${meta.h}` };
  return (
    <figure className={cn('break-inside-avoid', className)} style={style}>
      <Frame kind={meta.kind}>
        <div className="relative" style={ratio}>
          <img
            src={shotUrl(lang, figure.shot)}
            alt={figure.caption}
            width={meta.w}
            height={meta.h}
            loading={eager ? 'eager' : 'lazy'}
            decoding="async"
            className="absolute inset-0 size-full bg-surface-2 object-cover"
          />
          {pins.map((p, i) => {
            const [x, y, w, h] = p.box;
            return (
              <span
                key={p.key}
                className="pointer-events-none absolute rounded-md ring-2 ring-brand/80 ring-offset-1 ring-offset-white/70"
                style={{ left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${h}%` }}
              >
                <PinBadge
                  n={i + 1}
                  className={cn(
                    'absolute -translate-1/2',
                    // Keep the badge inside the picture when the element touches an edge.
                    x < 3 ? 'left-3' : 'left-0',
                    y < 4 ? 'top-3' : 'top-0',
                  )}
                />
              </span>
            );
          })}
        </div>
      </Frame>
      <figcaption className="mt-3 text-[13px] leading-relaxed text-ink-2 sm:text-sm">
        <span className="mr-1.5 font-extrabold text-brand-ink">{c.figureNo(number)}</span>
        {figure.caption}
        {pins.length > 0 && (
          <ol className="mt-2 grid gap-1.5" aria-label={c.pinsAria(pins.length)}>
            {pins.map((p, i) => (
              <li key={p.key} className="flex items-start gap-2 text-ink">
                <PinBadge n={i + 1} className="mt-px size-5 text-[11px] ring-0" />
                <span className="font-bold">{p.label}</span>
              </li>
            ))}
          </ol>
        )}
      </figcaption>
    </figure>
  );
}

/** A bare framed screenshot (the hero's collage): no callouts, no caption. */
export function ShotFrame({
  shot,
  alt,
  eager = false,
}: {
  shot: ShotName;
  alt: string;
  eager?: boolean;
}) {
  const lang = useLang();
  const meta = SHOTS[lang][shot];
  return (
    <Frame kind={meta.kind}>
      <img
        src={shotUrl(lang, shot)}
        alt={alt}
        width={meta.w}
        height={meta.h}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        className="block h-auto w-full bg-surface-2"
        style={{ aspectRatio: `${meta.w} / ${meta.h}` }}
      />
    </Frame>
  );
}
