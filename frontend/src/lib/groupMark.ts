import { getLang } from './i18n';

/**
 * Group marks: every group also gets a color + letter (A = red, B = blue, …) so students
 * can find each other in a busy classroom by holding up their screens. Purely visual and
 * derived from the group number, so teacher and students always agree.
 */

export type MarkColor =
  'red' | 'blue' | 'green' | 'yellow' | 'purple' | 'orange' | 'pink' | 'brown';

const COLORS: readonly { key: MarkColor; name: string; en: string }[] = [
  { key: 'red', name: 'あか', en: 'Red' },
  { key: 'blue', name: 'あお', en: 'Blue' },
  { key: 'green', name: 'みどり', en: 'Green' },
  { key: 'yellow', name: 'きいろ', en: 'Yellow' },
  { key: 'purple', name: 'むらさき', en: 'Purple' },
  { key: 'orange', name: 'オレンジ', en: 'Orange' },
  { key: 'pink', name: 'ピンク', en: 'Pink' },
  { key: 'brown', name: 'ちゃいろ', en: 'Brown' },
];

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

export interface GroupMark {
  letter: string;
  color: MarkColor;
  /** Color name in the UI language, so the mark never relies on color alone. */
  colorName: string;
  /** e.g. 「あかのA」 / "Red A" */
  label: string;
}

export function groupMark(groupNo: number): GroupMark {
  const index = Math.max(0, Math.floor(groupNo) - 1);
  const cycle = Math.floor(index / LETTERS.length);
  const letter = `${LETTERS[index % LETTERS.length] ?? 'A'}${cycle > 0 ? String(cycle + 1) : ''}`;
  const color = COLORS[index % COLORS.length] ?? COLORS[0];
  if (!color) throw new Error('no mark colors');
  if (getLang() === 'en') {
    return { letter, color: color.key, colorName: color.en, label: `${color.en} ${letter}` };
  }
  return { letter, color: color.key, colorName: color.name, label: `${color.name}の${letter}` };
}

/** Hex values of the --color-mark-* tokens, for canvas drawing (keep in sync with index.css). */
export const MARK_HEX: Record<MarkColor, { bg: string; fg: string }> = {
  red: { bg: '#d92d20', fg: '#ffffff' },
  blue: { bg: '#2f5bd8', fg: '#ffffff' },
  green: { bg: '#1f7a45', fg: '#ffffff' },
  yellow: { bg: '#f2c200', fg: '#2b2200' },
  purple: { bg: '#7c3aed', fg: '#ffffff' },
  orange: { bg: '#c2410c', fg: '#ffffff' },
  pink: { bg: '#c42a63', fg: '#ffffff' },
  brown: { bg: '#7a4b22', fg: '#ffffff' },
};

/** Static class names (Tailwind needs them spelled out). */
/**
 * `onWhite`: the mark's color as text on a white surface (e.g. the 見つけた！ button on the
 * full-screen mark). Fixed colors, independent of light/dark theme, so it always reads.
 */
export const MARK_CLASSES: Record<
  MarkColor,
  { bg: string; text: string; ring: string; onWhite: string }
> = {
  red: { bg: 'bg-mark-red', text: 'text-white', ring: 'ring-mark-red', onWhite: 'text-mark-red' },
  blue: {
    bg: 'bg-mark-blue',
    text: 'text-white',
    ring: 'ring-mark-blue',
    onWhite: 'text-mark-blue',
  },
  green: {
    bg: 'bg-mark-green',
    text: 'text-white',
    ring: 'ring-mark-green',
    onWhite: 'text-mark-green',
  },
  yellow: {
    bg: 'bg-mark-yellow',
    text: 'text-mark-ink-dark',
    ring: 'ring-mark-yellow',
    onWhite: 'text-mark-ink-dark',
  },
  purple: {
    bg: 'bg-mark-purple',
    text: 'text-white',
    ring: 'ring-mark-purple',
    onWhite: 'text-mark-purple',
  },
  orange: {
    bg: 'bg-mark-orange',
    text: 'text-white',
    ring: 'ring-mark-orange',
    onWhite: 'text-mark-orange',
  },
  pink: {
    bg: 'bg-mark-pink',
    text: 'text-white',
    ring: 'ring-mark-pink',
    onWhite: 'text-mark-pink',
  },
  brown: {
    bg: 'bg-mark-brown',
    text: 'text-white',
    ring: 'ring-mark-brown',
    onWhite: 'text-mark-brown',
  },
};
