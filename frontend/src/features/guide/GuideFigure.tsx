import { Maximize2 } from 'lucide-react';
import { useState, type CSSProperties, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { useLang } from '@/lib/i18n';
import { guideCopy, type GuideFigure as Figure } from './copy';
import { ExpandBadge, FigureViewer } from './FigureViewer';
import { shotUrl } from './guideConfig';
import { SHOTS, type ShotKind, type ShotMeta, type ShotName } from './shots';

/**
 * The number badge shared by the picture and its legend, so the two read as one. Inside the
 * zoom viewer it is counter-scaled (`--zoom`), so it stays a badge rather than a balloon.
 */
function PinBadge({ n, className }: { n: number; className?: string }) {
  return (
    <span
      className={cn(
        'tnum grid shrink-0 place-items-center rounded-full bg-brand font-extrabold text-white shadow-soft ring-white dark:text-canvas dark:ring-surface print:shadow-none',
        className,
      )}
      aria-hidden="true"
    >
      {n}
    </span>
  );
}

/** The callout ring: a thin white halo inside a brand line, thinned as the picture zooms. */
const PIN_RING: CSSProperties = {
  boxShadow:
    '0 0 0 calc(1px / var(--zoom, 1)) rgb(255 255 255 / 0.7), 0 0 0 calc(3px / var(--zoom, 1)) color-mix(in oklab, var(--brand) 80%, transparent)',
};

interface PlacedPin {
  key: string;
  label: string;
  box: readonly [number, number, number, number];
}

function PinOverlay({ pins, large = false }: { pins: readonly PlacedPin[]; large?: boolean }) {
  return pins.map((p, i) => {
    const [x, y, w, h] = p.box;
    return (
      <span
        key={p.key}
        className="pointer-events-none absolute rounded-md"
        style={{ left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${h}%`, ...PIN_RING }}
      >
        <PinBadge
          n={i + 1}
          className={cn(
            'absolute -translate-1/2 scale-[calc(1/var(--zoom,1))]',
            // Phones: a smaller badge, so neighbouring callouts on a desktop shot don't collide.
            large
              ? 'size-7 text-sm ring-2'
              : 'size-5 text-[11px] ring-[1.5px] sm:size-6 sm:text-xs sm:ring-2',
            // Keep the badge inside the picture when the element touches an edge.
            x < 3 ? 'left-3' : 'left-0',
            y < 4 ? 'top-3' : 'top-0',
          )}
        />
      </span>
    );
  });
}

function PinLegend({ pins, aria }: { pins: readonly PlacedPin[]; aria: string }) {
  return (
    <ol className="grid gap-1.5" aria-label={aria}>
      {pins.map((p, i) => (
        <li key={p.key} className="flex items-start gap-2 text-ink">
          <PinBadge n={i + 1} className="mt-px size-5 text-[11px]" />
          <span className="font-bold">{p.label}</span>
        </li>
      ))}
    </ol>
  );
}

/** Browser window, phone or a plain card — the frame tells the reader which device it is. */
function Frame({
  kind,
  expandable = false,
  children,
}: {
  kind: ShotKind;
  /** Browser windows show the "expand" mark in their own title bar, clear of the picture. */
  expandable?: boolean;
  children: ReactNode;
}) {
  if (kind === 'phone') {
    return (
      <div className="rounded-[1.6rem] bg-ink p-1 shadow-card ring-1 ring-line sm:rounded-[1.75rem] sm:p-[5px] dark:bg-surface-3 print:shadow-none">
        <div className="overflow-hidden rounded-[1.35rem] bg-canvas sm:rounded-[1.45rem]">
          {children}
        </div>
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
      <div className="relative flex h-5 items-center gap-1.5 border-b border-line bg-surface-2 px-2.5 sm:h-7 sm:px-3">
        {['bg-mark-red', 'bg-mark-yellow', 'bg-mark-green'].map((c) => (
          <span key={c} className={cn('size-1.5 rounded-full opacity-70 sm:size-2.5', c)} />
        ))}
        <span className="mx-auto h-3 w-2/5 max-w-60 rounded-full bg-surface ring-1 ring-line sm:h-4" />
        {expandable ? (
          <Maximize2
            className="absolute right-2 size-3 text-muted transition-colors duration-(--duration-fast) group-hover:text-brand-ink sm:right-3 sm:size-3.5 print:hidden"
            aria-hidden="true"
          />
        ) : null}
      </div>
      {children}
    </div>
  );
}

/**
 * A screenshot with numbered callouts: each callout rings the element it explains (boxes
 * measured on the live page when the shot was taken) and the legend below repeats the
 * numbers with words — the picture never has to be read alone. A tap opens it full screen
 * to zoom in (a desktop screen shrunk to a phone's width is otherwise too small to read).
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
  const [open, setOpen] = useState(false);
  // Mounted on first use only, then kept so the closing animation can play.
  const [viewed, setViewed] = useState(false);
  const meta: ShotMeta = SHOTS[lang][figure.shot];
  const pins = (figure.pins ?? []).flatMap((p) => {
    const box = meta.pins[p.key];
    return box ? [{ ...p, box }] : [];
  });
  const src = shotUrl(lang, figure.shot);
  // Height follows the shot's own aspect ratio, reserved before the image arrives.
  const ratio: CSSProperties = { aspectRatio: `${meta.w} / ${meta.h}` };
  return (
    <figure className={cn('break-inside-avoid', className)} style={style}>
      <button
        type="button"
        onClick={() => {
          setViewed(true);
          setOpen(true);
        }}
        aria-label={c.expandFigure(number)}
        className="group relative block w-full cursor-zoom-in rounded-lg text-left outline-none transition-transform duration-(--duration-fast) focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface active:scale-[0.99]"
      >
        <Frame kind={meta.kind} expandable>
          <div className="relative" style={ratio}>
            <img
              src={src}
              alt={figure.caption}
              width={meta.w}
              height={meta.h}
              loading={eager ? 'eager' : 'lazy'}
              decoding="async"
              className="absolute inset-0 size-full bg-surface-2 object-cover"
            />
            <PinOverlay pins={pins} />
          </div>
        </Frame>
        {meta.kind === 'phone' || meta.kind === 'crop' ? (
          <ExpandBadge
            className={cn(
              'absolute',
              meta.kind === 'phone' ? 'right-2.5 bottom-2.5' : 'right-1.5 bottom-1.5',
            )}
          />
        ) : null}
      </button>
      <figcaption className="mt-3 text-[13px] leading-relaxed text-ink-2 sm:text-sm">
        <span className="mr-1.5 font-extrabold text-brand-ink">{c.figureNo(number)}</span>
        {figure.caption}
        {pins.length > 0 && (
          <div className="mt-2">
            <PinLegend pins={pins} aria={c.pinsAria(pins.length)} />
          </div>
        )}
      </figcaption>
      {viewed ? (
        <FigureViewer
          open={open}
          onClose={() => setOpen(false)}
          label={c.figureNo(number)}
          title={figure.caption}
          ratio={meta.w / meta.h}
          legend={
            pins.length > 0 ? (
              <div className="text-sm">
                <PinLegend pins={pins} aria={c.pinsAria(pins.length)} />
              </div>
            ) : undefined
          }
        >
          <div className="relative size-full overflow-hidden rounded-md bg-surface-2 shadow-card">
            <img
              src={src}
              alt=""
              draggable={false}
              className="absolute inset-0 size-full object-cover"
            />
            <PinOverlay pins={pins} large />
          </div>
        </FigureViewer>
      ) : null}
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
