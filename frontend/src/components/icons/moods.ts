import type { Choice } from '@/types/protocol';

/**
 * The three understanding characters (replace 😄 🤔 🙋). Drawn on a 48 × 48 grid:
 * a rounded face in the semantic color with white features, so they read at 20 px in a
 * stats list and at 96 px on a student's choice card alike.
 *
 * Paints: 'face' = the mood color, 'ink' = white features, 'soft' = translucent white.
 */

type Paint = 'face' | 'ink' | 'soft';

export type MoodPart =
  | { kind: 'circle'; cx: number; cy: number; r: number; fill: Paint }
  | { kind: 'path'; d: string; fill?: Paint; stroke?: Paint; width?: number };

export const MOOD_COLORS: Record<Choice, { css: string; hex: string }> = {
  ok: { css: 'var(--ok)', hex: '#1e8e3e' },
  unsure: { css: 'var(--unsure)', hex: '#1a73e8' },
  help: { css: 'var(--help)', hex: '#e37400' },
};

const SHINE: MoodPart = {
  kind: 'path',
  d: 'M12.6 15.2a14 14 0 0 1 8-6.4',
  stroke: 'soft',
  width: 3,
};

export const MOODS: Record<Choice, readonly MoodPart[]> = {
  // わかった！ — beaming: happy closed eyes, big open smile, rosy cheeks.
  ok: [
    { kind: 'circle', cx: 24, cy: 25, r: 19.5, fill: 'face' },
    SHINE,
    { kind: 'path', d: 'M14.8 23.4q3-3.8 6 0', stroke: 'ink', width: 3 },
    { kind: 'path', d: 'M27.2 23.4q3-3.8 6 0', stroke: 'ink', width: 3 },
    { kind: 'path', d: 'M15.6 28.6h16.8a8.4 8.4 0 0 1-16.8 0Z', fill: 'ink' },
    { kind: 'circle', cx: 12.6, cy: 28.8, r: 2.4, fill: 'soft' },
    { kind: 'circle', cx: 35.4, cy: 28.8, r: 2.4, fill: 'soft' },
  ],
  // だいたいOK — thinking: one raised brow, eyes glancing up, a lopsided little smile.
  unsure: [
    { kind: 'circle', cx: 24, cy: 25, r: 19.5, fill: 'face' },
    SHINE,
    { kind: 'path', d: 'M14.6 18.4q3-1.2 6 .2', stroke: 'ink', width: 2.6 },
    { kind: 'path', d: 'M27.4 16.8q3-2.2 6.2-.2', stroke: 'ink', width: 2.6 },
    { kind: 'circle', cx: 18.2, cy: 23.6, r: 2.5, fill: 'ink' },
    { kind: 'circle', cx: 30.4, cy: 23.2, r: 2.5, fill: 'ink' },
    { kind: 'path', d: 'M18.2 32.8q4.4 1.8 7.6-.4t5.2-2.2', stroke: 'ink', width: 3 },
  ],
  // 教えてほしい！ — eager: wide eyes, small "oh" mouth, a hand raised high.
  help: [
    // Raised arm + open hand (palm, three fingers, thumb), drawn behind the face.
    { kind: 'path', d: 'M33 24.5 36.4 16.5', stroke: 'face', width: 5.4 },
    {
      kind: 'path',
      d: 'M34.4 7.4a1.9 1.9 0 0 1 3.8 0v-1a1.9 1.9 0 0 1 3.8 0v1.6a1.9 1.9 0 0 1 3.4 1.2v5.4a6 6 0 0 1-6 6h-.6a5.6 5.6 0 0 1-5.1-3.3l-2-4.4a1.8 1.8 0 0 1 3-1.9l-.3-3.6Z',
      fill: 'face',
    },
    { kind: 'path', d: 'M38.2 7.6v3.4M42 7.4v3.6', stroke: 'soft', width: 1.3 },
    { kind: 'circle', cx: 21.6, cy: 27, r: 18, fill: 'face' },
    { kind: 'path', d: 'M10.4 17.4a13 13 0 0 1 7.6-6', stroke: 'soft', width: 3 },
    { kind: 'circle', cx: 15.8, cy: 25.4, r: 2.8, fill: 'ink' },
    { kind: 'circle', cx: 27.4, cy: 25.4, r: 2.8, fill: 'ink' },
    { kind: 'circle', cx: 16.8, cy: 24.4, r: 0.9, fill: 'face' },
    { kind: 'circle', cx: 28.4, cy: 24.4, r: 0.9, fill: 'face' },
    { kind: 'path', d: 'M21.6 30.4a3.2 3.6 0 1 1 0 7.2 3.2 3.6 0 1 1 0-7.2Z', fill: 'ink' },
  ],
};

export function paintOf(paint: Paint, face: string): string {
  if (paint === 'face') return face;
  if (paint === 'ink') return '#ffffff';
  return 'rgba(255,255,255,0.32)';
}
