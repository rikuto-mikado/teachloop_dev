import type { Choice } from '@/types/protocol';
import {
  GLYPHS,
  STROKE_WIDTH,
  TONE_OPACITY,
  type GlyphName,
  type Part,
  type PartStyle,
} from './glyphs';
import { MOOD_COLORS, MOODS, paintOf } from './moods';

/** Standalone SVG markup for the same drawings (canvas images can't use React). */

function style(s: PartStyle | undefined, color: string): string {
  if (s?.solid) return `fill="${color}" stroke="none"`;
  if (s?.tone) return `fill="${color}" fill-opacity="${TONE_OPACITY}" stroke="none"`;
  const width = s?.sw ? ` stroke-width="${s.sw}"` : '';
  if (s?.toned) return `fill="${color}" fill-opacity="${TONE_OPACITY}"${width}`;
  return `fill="none"${width}`;
}

function part(p: Part, color: string): string {
  switch (p[0]) {
    case 'path':
      return `<path d="${p[1]}" ${style(p[2], color)}/>`;
    case 'circle':
      return `<circle cx="${p[1]}" cy="${p[2]}" r="${p[3]}" ${style(p[4], color)}/>`;
    case 'rect':
      return `<rect x="${p[1]}" y="${p[2]}" width="${p[3]}" height="${p[4]}" rx="${p[5]}" ${style(p[6], color)}/>`;
  }
}

export function glyphMarkup(name: GlyphName, color: string): string {
  const body = GLYPHS[name].map((p) => part(p, color)).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="96" height="96" stroke="${color}" stroke-width="${STROKE_WIDTH}" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
}

export function moodMarkup(mood: Choice): string {
  const face = MOOD_COLORS[mood].hex;
  const body = MOODS[mood]
    .map((p) =>
      p.kind === 'circle'
        ? `<circle cx="${p.cx}" cy="${p.cy}" r="${p.r}" fill="${paintOf(p.fill, face)}"/>`
        : `<path d="${p.d}" fill="${p.fill ? paintOf(p.fill, face) : 'none'}"${
            p.stroke ? ` stroke="${paintOf(p.stroke, face)}" stroke-width="${p.width ?? 2}"` : ''
          } stroke-linecap="round" stroke-linejoin="round"/>`,
    )
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="192" height="192">${body}</svg>`;
}

/** Load markup as an image for drawImage(). */
export function svgImage(markup: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('svg image failed'));
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`;
  });
}
