import { createContext, useContext, useId, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

/**
 * A tiny kit for the developer guide's inline SVG diagrams. Every colour is a theme token
 * (fill-/stroke- utilities), so a diagram follows light/dark on screen and prints as crisp
 * vectors on the forced-light A4 page. Font sizes are in viewBox units.
 */

export type Tone = 'brand' | 'mint' | 'plain' | 'muted';

const BOX: Record<Tone, string> = {
  brand: 'fill-brand-soft stroke-brand',
  mint: 'fill-mint-soft stroke-mint',
  plain: 'fill-surface stroke-line-strong',
  muted: 'fill-surface-2 stroke-line',
};

const TITLE: Record<Tone, string> = {
  brand: 'fill-brand-ink',
  mint: 'fill-mint-ink',
  plain: 'fill-ink',
  muted: 'fill-ink',
};

const STROKE: Record<Tone, string> = {
  brand: 'stroke-brand',
  mint: 'stroke-mint',
  plain: 'stroke-ink-2',
  muted: 'stroke-faint',
};

const MARKER_FILL: Record<Tone, string> = {
  brand: 'fill-brand',
  mint: 'fill-mint',
  plain: 'fill-ink-2',
  muted: 'fill-faint',
};

const TONES: readonly Tone[] = ['brand', 'mint', 'plain', 'muted'];

/** Marker ids are per diagram: several diagrams share one page. */
const MarkerPrefix = createContext('dg');

/**
 * The `<svg>` itself: accessible as one image (title + description), with the arrowheads
 * every diagram uses.
 */
export function DiagramSvg({
  width,
  height,
  title,
  desc,
  children,
}: {
  width: number;
  height: number;
  title: string;
  desc: string;
  children: ReactNode;
}) {
  // useId may contain characters that are not valid in a url(#…) reference.
  const prefix = `dg${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-labelledby={`${prefix}-t ${prefix}-d`}
      className="block h-auto w-full font-sans select-none"
    >
      <title id={`${prefix}-t`}>{title}</title>
      <desc id={`${prefix}-d`}>{desc}</desc>
      <defs>
        {TONES.map((tone) => (
          <marker
            key={tone}
            id={`${prefix}-${tone}`}
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="10"
            markerHeight="10"
            markerUnits="userSpaceOnUse"
            orient="auto-start-reverse"
          >
            <path d="M0 0.5 L10 5 L0 9.5 Z" className={MARKER_FILL[tone]} />
          </marker>
        ))}
      </defs>
      <MarkerPrefix.Provider value={prefix}>{children}</MarkerPrefix.Provider>
    </svg>
  );
}

/** A line of text inside a box: plain words, or a file / identifier in monospace. */
export type Line = string | { mono: string };

/**
 * A rounded box with a title and up to a few lines, vertically centred. `center` centres the
 * text; otherwise it is set from the left padding.
 */
export function Box({
  x,
  y,
  w,
  h,
  tone = 'plain',
  title,
  mono = false,
  subtitle,
  lines = [],
  dashed = false,
  center = false,
  titleSize = 16,
  lineSize = 13,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  tone?: Tone;
  title: string;
  mono?: boolean;
  subtitle?: string;
  lines?: readonly Line[];
  dashed?: boolean;
  center?: boolean;
  titleSize?: number;
  lineSize?: number;
}) {
  const gap = Math.round(lineSize * 1.5);
  const rows = (subtitle ? 1 : 0) + lines.length;
  const block = titleSize + rows * gap;
  const top = y + (h - block) / 2;
  const tx = center ? x + w / 2 : x + 16;
  const anchor = center ? 'middle' : 'start';
  let row = 0;
  const next = () => top + titleSize + gap * ++row - lineSize * 0.28;
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={12}
        strokeWidth={1.5}
        strokeDasharray={dashed ? '6 5' : undefined}
        className={cn(BOX[tone], dashed && 'stroke-faint')}
      />
      <text
        x={tx}
        y={top + titleSize * 0.8}
        textAnchor={anchor}
        fontSize={titleSize}
        fontWeight={800}
        className={cn(TITLE[tone], mono && 'font-mono')}
      >
        {title}
      </text>
      {subtitle ? (
        <text
          x={tx}
          y={next()}
          textAnchor={anchor}
          fontSize={lineSize + 0.5}
          fontWeight={700}
          className="fill-ink"
        >
          {subtitle}
        </text>
      ) : null}
      {lines.map((line, i) => {
        const isMono = typeof line !== 'string';
        return (
          <text
            key={i}
            x={tx}
            y={next()}
            textAnchor={anchor}
            fontSize={isMono ? lineSize - 0.5 : lineSize}
            fontWeight={isMono ? 600 : 500}
            className={isMono ? 'fill-muted font-mono' : 'fill-ink-2'}
          >
            {isMono ? line.mono : line}
          </text>
        );
      })}
    </g>
  );
}

/** A connector along `d`, with an arrowhead at the end (and the start when `both`). */
export function Arrow({
  d,
  tone = 'brand',
  both = false,
  dashed = false,
  width = 2,
}: {
  d: string;
  tone?: Tone;
  both?: boolean;
  dashed?: boolean;
  width?: number;
}) {
  const prefix = useContext(MarkerPrefix);
  const marker = `url(#${prefix}-${tone})`;
  return (
    <path
      d={d}
      fill="none"
      strokeWidth={width}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeDasharray={dashed ? '5 5' : undefined}
      markerEnd={marker}
      markerStart={both ? marker : undefined}
      className={STROKE[tone]}
    />
  );
}

/**
 * Free text with a halo in the canvas colour, so a label can sit on a line or a dashed
 * frame and stay legible.
 */
export function Label({
  x,
  y,
  children,
  anchor = 'middle',
  size = 12.5,
  weight = 700,
  tone = 'muted',
  mono = false,
  rotate,
}: {
  x: number;
  y: number;
  children: ReactNode;
  anchor?: 'start' | 'middle' | 'end';
  size?: number;
  weight?: number;
  tone?: 'ink' | 'ink2' | 'muted' | 'brand' | 'mint';
  mono?: boolean;
  /** Degrees about (x, y): -90 runs a label up a vertical line. */
  rotate?: number;
}) {
  const fill = {
    ink: 'fill-ink',
    ink2: 'fill-ink-2',
    muted: 'fill-muted',
    brand: 'fill-brand-ink',
    mint: 'fill-mint-ink',
  }[tone];
  return (
    <text
      x={x}
      y={y}
      textAnchor={anchor}
      fontSize={size}
      fontWeight={weight}
      transform={rotate ? `rotate(${rotate} ${x} ${y})` : undefined}
      dominantBaseline={rotate ? 'central' : undefined}
      paintOrder="stroke"
      strokeWidth={5}
      strokeLinejoin="round"
      className={cn(fill, 'stroke-surface', mono && 'font-mono')}
    >
      {children}
    </text>
  );
}

/** A check mark inside a member circle. */
export function Check({ cx, cy }: { cx: number; cy: number }) {
  return (
    <path
      d={`M${cx - 8} ${cy} l5.5 5.5 l10.5 -11`}
      fill="none"
      strokeWidth={3}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="stroke-mint-ink"
    />
  );
}

/** A lane's heading: a brand bar and a title. */
export function LaneTitle({ y, children }: { y: number; children: string }) {
  return (
    <g>
      <rect x={20} y={y} width={4} height={26} rx={2} className="fill-brand" />
      <text x={34} y={y + 19} fontSize={15} fontWeight={800} className="fill-ink">
        {children}
      </text>
    </g>
  );
}
