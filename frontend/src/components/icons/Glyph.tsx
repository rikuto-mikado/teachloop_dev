import { cn } from '@/lib/cn';
import type { Choice } from '@/types/protocol';
import {
  GLYPHS,
  STROKE_WIDTH,
  TONE_OPACITY,
  type GlyphName,
  type Part,
  type PartStyle,
} from './glyphs';
import { MOOD_COLORS, MOODS, paintOf, type MoodPart } from './moods';

function paint(style: PartStyle | undefined) {
  if (style?.solid) return { fill: 'currentColor', stroke: 'none' };
  if (style?.tone) return { fill: 'currentColor', fillOpacity: TONE_OPACITY, stroke: 'none' };
  if (style?.toned)
    return { fill: 'currentColor', fillOpacity: TONE_OPACITY, strokeWidth: style.sw };
  return { fill: 'none', strokeWidth: style?.sw };
}

function renderPart(part: Part, key: number) {
  switch (part[0]) {
    case 'path':
      return <path key={key} d={part[1]} {...paint(part[2])} />;
    case 'circle':
      return <circle key={key} cx={part[1]} cy={part[2]} r={part[3]} {...paint(part[4])} />;
    case 'rect':
      return (
        <rect
          key={key}
          x={part[1]}
          y={part[2]}
          width={part[3]}
          height={part[4]}
          rx={part[5]}
          {...paint(part[6])}
        />
      );
  }
}

/**
 * One of the app's own icons (TeachLoop Glyphs). Decorative by default; pass `label`
 * when the icon carries meaning on its own.
 */
export function Glyph({
  name,
  className,
  label,
}: {
  name: GlyphName;
  className?: string;
  label?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={STROKE_WIDTH}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn('inline-block size-[1.15em] shrink-0 align-[-0.2em]', className)}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
    >
      {GLYPHS[name].map(renderPart)}
    </svg>
  );
}

function renderMoodPart(part: MoodPart, key: number, face: string) {
  if (part.kind === 'circle')
    return (
      <circle key={key} cx={part.cx} cy={part.cy} r={part.r} fill={paintOf(part.fill, face)} />
    );
  return (
    <path
      key={key}
      d={part.d}
      fill={part.fill ? paintOf(part.fill, face) : 'none'}
      stroke={part.stroke ? paintOf(part.stroke, face) : undefined}
      strokeWidth={part.width}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  );
}

/** The understanding characters: わかった (ok) / だいたいOK (unsure) / 教えてほしい (help). */
export function MoodFace({
  mood,
  className,
  label,
}: {
  mood: Choice;
  className?: string;
  label?: string;
}) {
  const face = MOOD_COLORS[mood].css;
  return (
    <svg
      viewBox="0 0 48 48"
      className={cn('inline-block size-[1.3em] shrink-0 align-[-0.3em]', className)}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
    >
      {MOODS[mood].map((part, i) => renderMoodPart(part, i, face))}
    </svg>
  );
}
