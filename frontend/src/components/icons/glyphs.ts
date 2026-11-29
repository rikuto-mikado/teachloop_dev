/**
 * TeachLoop Glyphs — the app's own icon set (replaces emoji; CLAUDE.md §8.1).
 *
 * Style: 24 × 24 grid, 1.9 px round strokes in currentColor, plus a soft "tone" fill
 * (currentColor at low opacity) that gives every glyph the same friendly depth.
 * Shapes are data, so the same drawing renders as React (Glyph.tsx) and as standalone
 * SVG markup (for canvas images).
 */

export interface PartStyle {
  /** Soft fill only (currentColor at TONE_OPACITY), no stroke. */
  tone?: boolean;
  /** Soft fill + stroke. */
  toned?: boolean;
  /** Solid currentColor fill, no stroke. */
  solid?: boolean;
  /** Stroke width override. */
  sw?: number;
}

export type Part =
  | readonly ['path', string, PartStyle?]
  | readonly ['circle', number, number, number, PartStyle?]
  | readonly ['rect', number, number, number, number, number, PartStyle?];

export const TONE_OPACITY = 0.18;
export const STROKE_WIDTH = 1.9;

const T: PartStyle = { toned: true };
const S: PartStyle = { solid: true };
const F: PartStyle = { tone: true };

const PALM = [
  'M8.6 12.6V6.3a1.4 1.4 0 0 1 2.8 0V11',
  'M11.4 10.6V4.7a1.4 1.4 0 0 1 2.8 0v6',
  'M14.2 10.8V6.2a1.4 1.4 0 0 1 2.8 0v7.3c0 4.1-2.5 7.1-6.3 7.1-2.6 0-4.3-1.2-5.6-3.4l-2.3-3.9a1.45 1.45 0 0 1 2.4-1.6l2.4 2.7',
] as const;

const BUBBLE =
  'M5.2 4.6h13.6a2.6 2.6 0 0 1 2.6 2.6v7.7a2.6 2.6 0 0 1-2.6 2.6h-6.3L8 21v-3.5H5.2a2.6 2.6 0 0 1-2.6-2.6V7.2a2.6 2.6 0 0 1 2.6-2.6Z';

export const GLYPHS = {
  /** 教え合い・マッチング (was 🤝) */
  pair: [
    ['circle', 8, 7.4, 2.7, T],
    ['circle', 16, 7.4, 2.7, T],
    ['path', 'M2.8 19.6a5.4 5.4 0 0 1 8.6-4.4'],
    ['path', 'M10.6 19.6a5.4 5.4 0 0 1 10.8 0', T],
  ],
  /** 授業スタート (was 🚀) */
  rocket: [
    ['path', 'M12 2.8c3.2 2.1 4.8 5.4 4.6 9.6l-2.2 3.6H9.6l-2.2-3.6C7.2 8.2 8.8 4.9 12 2.8Z', T],
    ['circle', 12, 9.2, 1.8],
    ['path', 'M7.7 12.4 5 15.1l.7 2.8 3.4-1.7'],
    ['path', 'M16.3 12.4 19 15.1l-.7 2.8-3.4-1.7'],
    ['path', 'M10.4 18.4c.3 1.3.8 2.3 1.6 3.1.8-.8 1.3-1.8 1.6-3.1', T],
  ],
  /** 次の問題へ (was ➡️) */
  next: [
    ['rect', 3, 3, 18, 18, 5.5, F],
    ['path', 'M7.8 12h8.4'],
    ['path', 'M12.6 8.3 16.3 12l-3.7 3.7'],
  ],
  /** 組み直す (was 🔀) */
  shuffle: [
    ['path', 'M3.5 7.2h3c2 0 3.2.9 4.3 2.7l2.2 3.6c1.1 1.8 2.3 2.7 4.3 2.7h3.2'],
    ['path', 'M3.5 16.8h3c1.4 0 2.4-.4 3.3-1.3'],
    ['path', 'M14.2 8.4c.9-.8 1.9-1.2 3.3-1.2h3'],
    ['path', 'M18 4.6l2.6 2.6L18 9.8'],
    ['path', 'M18 14.2l2.6 2.6-2.6 2.6'],
  ],
  /** リセット (was 🔄) */
  reset: [
    ['circle', 12, 12, 7.5, F],
    ['path', 'M4.6 11.2A7.5 7.5 0 0 1 17.4 6.8'],
    ['path', 'M19.4 12.8A7.5 7.5 0 0 1 6.6 17.2'],
    ['path', 'M17.9 3.4l-.4 3.5-3.5-.4'],
    ['path', 'M6.1 20.6l.4-3.5 3.5.4'],
  ],
  /** 授業終了 (was 🏁) */
  flag: [
    ['path', 'M5.5 21V3.6'],
    ['path', 'M5.5 4.2h12.8l-2.7 4.1 2.7 4.1H5.5', T],
    ['rect', 8.6, 4.2, 3.2, 4.1, 0.6, S],
    ['rect', 11.8, 8.3, 3.2, 4.1, 0.6, S],
  ],
  /** 待機中 (was ⏳) */
  hourglass: [
    ['path', 'M6.5 3h11'],
    ['path', 'M6.5 21h11'],
    ['path', 'M7.6 3c0 4.2 4.4 5.6 4.4 9s-4.4 4.8-4.4 9'],
    ['path', 'M16.4 3c0 4.2-4.4 5.6-4.4 9s4.4 4.8 4.4 9'],
    ['path', 'M9 19.6c.8-1.9 2-2.7 3-2.7s2.2.8 3 2.7Z', S],
    ['path', 'M9.6 7.2h4.8L12 9.6Z', F],
  ],
  /** 回答受付中・変更する (was ✍️ ✏️) */
  pencil: [
    ['path', 'M15.3 4.2a2.1 2.1 0 0 1 3 0l1.5 1.5a2.1 2.1 0 0 1 0 3L9.1 19.4l-4.9 1.4 1.4-4.9Z', T],
    ['path', 'M13.6 5.9l4.5 4.5'],
  ],
  /** QRコード (was 📱) */
  phoneQr: [
    ['rect', 6, 2.6, 12, 18.8, 3, T],
    ['rect', 8.7, 6, 2.7, 2.7, 0.6, S],
    ['rect', 12.6, 6, 2.7, 2.7, 0.6, S],
    ['rect', 8.7, 9.9, 2.7, 2.7, 0.6, S],
    ['rect', 13.1, 10.4, 1.8, 1.8, 0.4, S],
    ['path', 'M10.5 18.2h3'],
  ],
  /** 生徒名を隠す (was 👁️) */
  eye: [
    [
      'path',
      'M2.8 12c2.1-4.1 5.3-6.2 9.2-6.2s7.1 2.1 9.2 6.2c-2.1 4.1-5.3 6.2-9.2 6.2S4.9 16.1 2.8 12Z',
      T,
    ],
    ['circle', 12, 12, 3],
    ['circle', 12, 12, 1.1, S],
  ],
  /** 生徒名を表示する (was 🙈) */
  eyeOff: [
    [
      'path',
      'M2.8 12c2.1-4.1 5.3-6.2 9.2-6.2s7.1 2.1 9.2 6.2c-2.1 4.1-5.3 6.2-9.2 6.2S4.9 16.1 2.8 12Z',
      F,
    ],
    ['path', 'M6.4 7.6C4.9 8.6 3.7 10.1 2.8 12c2.1 4.1 5.3 6.2 9.2 6.2 1.6 0 3-.3 4.3-1'],
    ['path', 'M10.2 5.9c.6-.1 1.2-.1 1.8-.1 3.9 0 7.1 2.1 9.2 6.2-.5 1-1.1 1.9-1.8 2.7'],
    ['path', 'M4 4l16 16'],
  ],
  /** 待機室 (was 🚪) */
  door: [
    ['path', 'M3.8 21h16.4'],
    ['path', 'M6.6 21V5.2a2.2 2.2 0 0 1 2.2-2.2h6.4a2.2 2.2 0 0 1 2.2 2.2V21', T],
    ['circle', 14.4, 12.4, 1.05, S],
  ],
  /** 授業のまとめ (was 📊) */
  chart: [
    ['path', 'M3.5 20.5h17'],
    ['rect', 5, 12.2, 3.4, 6.3, 1.1, T],
    ['rect', 10.3, 6.8, 3.4, 11.7, 1.1, T],
    ['rect', 15.6, 9.4, 3.4, 9.1, 1.1, T],
  ],
  /** 問題リスト (was 📝) */
  list: [
    ['rect', 5, 4, 14, 17.5, 2.6, T],
    ['rect', 9, 2.5, 6, 3.4, 1.2],
    ['path', 'M8.4 10.6l1.3 1.3 2.2-2.4'],
    ['path', 'M13.6 11h2.4'],
    ['path', 'M8.4 15.6l1.3 1.3 2.2-2.4'],
    ['path', 'M13.6 16h2.4'],
  ],
  /** 教え合いタイマー (was ⏱) */
  stopwatch: [
    ['circle', 12, 13.6, 7.6, T],
    ['path', 'M12 13.6V9.8'],
    ['path', 'M9.8 2.8h4.4'],
    ['path', 'M12 2.8V6'],
    ['path', 'M18.3 6.8l1.5-1.5'],
  ],
  /** 時間です (was ⏰) */
  alarm: [
    ['circle', 12, 13, 7.2, T],
    ['path', 'M12 9.3V13l2.6 1.9'],
    ['path', 'M3.8 6.6 6.8 4'],
    ['path', 'M20.2 6.6 17.2 4'],
    ['path', 'M7.4 19.9l-1.3 1.4'],
    ['path', 'M16.6 19.9l1.3 1.4'],
  ],
  /** 完了 (was ✅) */
  check: [
    ['circle', 12, 12, 9, T],
    ['path', 'M7.9 12.3l2.8 2.8 5.5-5.7'],
  ],
  /** 教え合い完了 (was 🙌) */
  highFive: [
    ['circle', 11.4, 14.6, 4.6, F],
    ...PALM.map((d) => ['path', d] as const),
    ['path', 'M19.4 3.4l-.9 1.7'],
    ['path', 'M21.2 7.2l-1.8.4'],
    ['path', 'M20.6 10.6l-1.6-.3', { sw: 1.6 }],
  ],
  /** あいさつ (was 👋) */
  wave: [
    ['circle', 11.4, 14.6, 4.6, F],
    ...PALM.map((d) => ['path', d] as const),
    ['path', 'M4.2 8.2a5.4 5.4 0 0 1 2.4-3.3'],
    ['path', 'M2 6.4A8 8 0 0 1 4.9 2.6'],
  ],
  /** グループチャット (was 💬) */
  chat: [
    ['path', BUBBLE, T],
    ['circle', 8, 11.1, 1.1, S],
    ['circle', 12, 11.1, 1.1, S],
    ['circle', 16, 11.1, 1.1, S],
  ],
  /** どこがわからない？ (was 🙋 in a quick phrase) */
  askBubble: [
    ['path', BUBBLE, T],
    ['path', 'M10 9a2.1 2.1 0 1 1 3.1 1.8c-.7.4-1.1.9-1.1 1.6v.3'],
    ['circle', 12, 14.9, 0.95, S],
  ],
  /** わかった！ (was 👍) */
  thumbsUp: [
    ['rect', 3.4, 10.4, 4.1, 9.8, 1.3],
    [
      'path',
      'M7.5 11l3.6-6.3c.4-.7 1.2-1 1.9-.7 1 .4 1.4 1.4 1.1 2.4l-.7 3h5a2 2 0 0 1 2 2.3l-1.1 6.6a2.2 2.2 0 0 1-2.2 1.9H7.5',
      T,
    ],
  ],
  /** ありがとう (was 😊) */
  heart: [
    [
      'path',
      'M12 20.2s-7.6-4.5-7.6-10.2A4.3 4.3 0 0 1 12 7.5a4.3 4.3 0 0 1 7.6 2.5c0 5.7-7.6 10.2-7.6 10.2Z',
      T,
    ],
  ],
  /** もう一回説明して (was 🙏) */
  replay: [
    ['circle', 12, 12, 7.6, F],
    ['path', 'M4.5 12A7.5 7.5 0 1 0 7 6.4'],
    ['path', 'M4.2 3.4v3.9h3.9'],
    ['path', 'M10.5 9.4v5.2l4.2-2.6Z', S],
  ],
  /** 部屋が見つからない (was 🔍) */
  search: [
    ['circle', 10.5, 10.5, 6.2, T],
    ['path', 'M15.1 15.1l5.4 5.4'],
  ],
  /** 先生用画面を開けない (was 🔒) */
  lock: [
    ['rect', 5, 10.4, 14, 10.6, 2.6, T],
    ['path', 'M8 10.4V7.8a4 4 0 0 1 8 0v2.6'],
    ['circle', 12, 15.6, 1.3, S],
  ],
  /** ページが見つからない (was 🧭) */
  compass: [
    ['circle', 12, 12, 9, T],
    ['path', 'M15.2 8.8l-1.8 4.6-4.6 1.8 1.8-4.6Z', S],
  ],
  /** 入室できない (was ⛔) */
  stop: [
    ['circle', 12, 12, 9, T],
    ['path', 'M7.6 12h8.8'],
  ],
  /** 今日のふりかえり (was 📒) */
  notebook: [
    ['rect', 5.4, 3, 13.2, 18, 2.6, T],
    ['path', 'M9 3v18'],
    ['path', 'M11.8 8h4'],
    ['path', 'M11.8 11.6h4'],
  ],
  /** 授業はおしまい (was 🎉) */
  party: [
    ['path', 'M4 20.4 8.2 8.4l7.4 7.4Z', T],
    ['path', 'M13.4 3.4c.3 1.4-.3 2.5-1.5 3.1'],
    ['path', 'M20.6 10.6c-1.4-.3-2.5.3-3.1 1.5'],
    ['path', 'M15.6 8.4l3-3'],
    ['circle', 17.4, 3.6, 1, S],
    ['circle', 20.4, 7, 0.9, S],
    ['circle', 10.6, 3.8, 0.8, S],
  ],
  /** 相手をさがす (was 📣) */
  megaphone: [
    [
      'path',
      'M3.8 10v4a1.5 1.5 0 0 0 1.5 1.5h1.6l9.1 4.6V3.9L6.9 8.5H5.3A1.5 1.5 0 0 0 3.8 10Z',
      T,
    ],
    ['path', 'M7.4 15.6l1.1 4.3'],
    ['path', 'M19.4 9.3a3.6 3.6 0 0 1 0 5.4'],
  ],
  /** 効果音オン */
  soundOn: [
    ['path', 'M3.8 9.4v5.2h3.6l4.8 4V5.4L7.4 9.4Z', T],
    ['path', 'M15.6 9a4.2 4.2 0 0 1 0 6'],
    ['path', 'M18.2 6.4a8 8 0 0 1 0 11.2'],
  ],
  /** 効果音オフ */
  soundOff: [
    ['path', 'M3.8 9.4v5.2h3.6l4.8 4V5.4L7.4 9.4Z', T],
    ['path', 'M15.8 9.6l4.8 4.8'],
    ['path', 'M20.6 9.6l-4.8 4.8'],
  ],
  /** グループの人数 */
  people: [
    ['circle', 12, 7.2, 2.7, T],
    ['circle', 5.6, 9.6, 2.1],
    ['circle', 18.4, 9.6, 2.1],
    ['path', 'M7.2 19.6c0-2.8 2.1-4.9 4.8-4.9s4.8 2.1 4.8 4.9', T],
    ['path', 'M2.2 18.2c.2-2.1 1.6-3.5 3.4-3.5.6 0 1.1.1 1.6.4'],
    ['path', 'M21.8 18.2c-.2-2.1-1.6-3.5-3.4-3.5-.6 0-1.1.1-1.6.4'],
  ],
  /** 説明を開く */
  info: [
    ['circle', 12, 12, 9, T],
    ['path', 'M12 11v5.2'],
    ['circle', 12, 7.7, 1.15, S],
  ],
  /** 体験モード */
  sparkle: [
    [
      'path',
      'M12 3.2c.6 3.9 2.6 6 6.4 6.6-3.8.6-5.8 2.7-6.4 6.6-.6-3.9-2.6-6-6.4-6.6 3.8-.6 5.8-2.7 6.4-6.6Z',
      T,
    ],
    [
      'path',
      'M18.6 15.4c.3 1.6 1.1 2.4 2.6 2.7-1.5.3-2.3 1.1-2.6 2.7-.3-1.6-1.1-2.4-2.6-2.7 1.5-.3 2.3-1.1 2.6-2.7Z',
      S,
    ],
  ],
} as const satisfies Record<string, readonly Part[]>;

export type GlyphName = keyof typeof GLYPHS;
