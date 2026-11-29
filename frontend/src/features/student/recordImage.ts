import { glyphMarkup, moodMarkup, svgImage } from '@/components/icons/markup';
import { downloadBlob, isoDate, jpDate } from '@/lib/download';
import { groupMark, MARK_HEX } from '@/lib/groupMark';
import type { Choice, RecordRow } from '@/types/protocol';
import { choiceCopy, recheckCopy, studentCopy } from './copy';
import { recordLine } from './logic';
import { commonCopy } from '@/lib/commonCopy';

/**
 * Draws a student's "today's record" card as a PNG (1080 px wide, phone-photo friendly).
 * Canvas instead of a screenshot library: zero dependencies and pixel-exact output.
 */

const W = 1080;
const PAD = 72;
const FONT =
  '"Noto Sans JP", "Hiragino Sans", "Hiragino Kaku Gothic ProN", "Yu Gothic", system-ui, sans-serif';

const CHOICE_COLORS: Record<Choice, { bg: string; ink: string }> = {
  ok: { bg: '#e6f4ea', ink: '#0d652d' },
  unsure: { bg: '#e8f0fe', ink: '#174ea6' },
  help: { bg: '#fef3e2', ink: '#8a4b00' },
};

function font(weight: number, size: number): string {
  return `${weight} ${size}px ${FONT}`;
}

/** Wrap text into at most `maxLines` lines of `width` px (character-based: Japanese has no spaces). */
export function wrapText(
  measure: (text: string) => number,
  text: string,
  width: number,
  maxLines: number,
): string[] {
  const lines: string[] = [];
  let current = '';
  for (const char of Array.from(text)) {
    if (measure(current + char) > width && current) {
      lines.push(current);
      current = char;
      if (lines.length === maxLines) break;
    } else {
      current += char;
    }
  }
  if (lines.length < maxLines && current) lines.push(current);
  const used = lines.join('').length;
  if (used < Array.from(text).length && lines.length > 0) {
    let last = lines[lines.length - 1] ?? '';
    while (last && measure(`${last}…`) > width) last = last.slice(0, -1);
    lines[lines.length - 1] = `${last}…`;
  }
  return lines;
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

async function ensureFonts(): Promise<void> {
  try {
    await Promise.all([
      document.fonts.load(font(800, 40)),
      document.fonts.load(font(700, 32)),
      document.fonts.load(font(500, 28)),
    ]);
  } catch {
    /* fall back to system fonts */
  }
}

export async function renderRecordImage(
  record: RecordRow[],
  meta: { name: string; roomCode: string; date?: Date },
): Promise<Blob> {
  await ensureFonts();
  // The app's own characters and icons, drawn from the same shapes as the UI.
  const [faces, party] = await Promise.all([
    Promise.all((['ok', 'unsure', 'help'] as const).map((m) => svgImage(moodMarkup(m)))),
    svgImage(glyphMarkup('party', '#4f46e5')),
  ]);
  const faceOf: Record<Choice, HTMLImageElement | undefined> = {
    ok: faces[0],
    unsure: faces[1],
    help: faces[2],
  };
  const c = studentCopy.record;
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas unavailable');

  const measureWith = (f: string) => (text: string) => {
    ctx.font = f;
    return ctx.measureText(text).width;
  };
  const inner = W - PAD * 2;
  const cardPad = 36;
  const markSize = 64;

  // Layout pass: card heights depend on wrapped titles. Each card, top to bottom:
  // "#n" (40) · title lines (52 each) · gap (8) · choice pill (52 + 16) · detail line (36).
  const cards = record.map((row) => {
    const hasMark = row.groupNo !== null && row.groupType !== 'all_help';
    const titleWidth = inner - cardPad * 2 - (hasMark ? markSize + 24 : 0);
    const titleLines = wrapText(measureWith(font(800, 38)), row.title, titleWidth, 2);
    const detail = recordLine(row);
    const height = cardPad * 2 + 40 + titleLines.length * 52 + 8 + 68 + 36;
    return { row, hasMark, titleLines, detail, height };
  });
  const headerH = 352;
  const footerH = 170;
  const gap = 28;
  const H = Math.max(
    1080,
    headerH + cards.reduce((sum, card) => sum + card.height + gap, 0) + footerH,
  );

  const scale = 1; // 1080 px is already crisp on phones and small enough to share
  canvas.width = W * scale;
  canvas.height = H * scale;
  ctx.scale(scale, scale);
  ctx.textBaseline = 'top';

  // Background + soft brand corner (echoes the landing page).
  ctx.fillStyle = '#f6f7fb';
  ctx.fillRect(0, 0, W, H);
  const glow = ctx.createRadialGradient(W, 0, 0, W, 0, 720);
  glow.addColorStop(0, 'rgba(79,70,229,0.22)');
  glow.addColorStop(1, 'rgba(79,70,229,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // Header.
  ctx.fillStyle = '#4f46e5';
  ctx.font = font(800, 34);
  ctx.fillText('TeachLoop', PAD, PAD);
  ctx.fillStyle = '#101828';
  ctx.font = font(800, 64);
  ctx.fillText(c.imageTitle, PAD, PAD + 56);
  ctx.fillStyle = '#5d6779';
  ctx.font = font(700, 32);
  const who =
    wrapText(measureWith(font(700, 32)), studentCopy.misc.who(meta.name), inner, 1)[0] ?? '';
  ctx.fillText(who, PAD, PAD + 148);
  ctx.font = font(500, 28);
  ctx.fillText(
    `${jpDate(meta.date)}${commonCopy.sep}${studentCopy.misc.room(meta.roomCode)}`,
    PAD,
    PAD + 196,
  );

  // Cards.
  let y = headerH;
  for (const [i, card] of cards.entries()) {
    ctx.save();
    ctx.shadowColor = 'rgba(16,24,40,0.08)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 8;
    ctx.fillStyle = '#ffffff';
    roundRect(ctx, PAD, y, inner, card.height, 28);
    ctx.fill();
    ctx.restore();

    // The group mark (same color + letter the student held up in class).
    if (card.hasMark && card.row.groupNo !== null) {
      const mark = groupMark(card.row.groupNo);
      const hex = MARK_HEX[mark.color];
      const mx = PAD + inner - cardPad - markSize;
      ctx.fillStyle = hex.bg;
      roundRect(ctx, mx, y + cardPad, markSize, markSize, 16);
      ctx.fill();
      ctx.fillStyle = hex.fg;
      ctx.font = font(900, mark.letter.length > 1 ? 26 : 38);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(mark.letter, mx + markSize / 2, y + cardPad + markSize / 2 + 2);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
    }

    let cy = y + cardPad;
    ctx.fillStyle = '#8a93a6';
    ctx.font = font(700, 26);
    ctx.fillText(`#${i + 1}`, PAD + cardPad, cy);
    cy += 40;
    ctx.fillStyle = '#101828';
    ctx.font = font(800, 38);
    for (const line of card.titleLines) {
      ctx.fillText(line, PAD + cardPad, cy);
      cy += 52;
    }
    cy += 8;

    // Choice pill, then (もう一回チェック) an arrow and the understanding after teaching.
    const pill = (value: Choice, label: string, x: number): number => {
      const colors = CHOICE_COLORS[value];
      ctx.font = font(800, 30);
      const pillW = ctx.measureText(label).width + 40 + 50;
      ctx.fillStyle = colors.bg;
      roundRect(ctx, x, cy, pillW, 52, 26);
      ctx.fill();
      const face = faceOf[value];
      if (face) ctx.drawImage(face, x + 8, cy + 6, 40, 40);
      ctx.fillStyle = colors.ink;
      ctx.fillText(label, x + 56, cy + 10);
      return x + pillW;
    };
    const afterFirst = pill(card.row.choice, choiceCopy[card.row.choice].label, PAD + cardPad);
    if (card.row.recheck) {
      ctx.fillStyle = '#8a93a6';
      ctx.font = font(800, 30);
      ctx.fillText('→', afterFirst + 14, cy + 10);
      pill(card.row.recheck, recheckCopy[card.row.recheck].label, afterFirst + 58);
    }
    cy += 68;

    ctx.fillStyle = '#344054';
    ctx.font = font(500, 28);
    const detail =
      wrapText(measureWith(font(500, 28)), card.detail, inner - cardPad * 2, 1)[0] ?? '';
    ctx.fillText(detail, PAD + cardPad, cy);

    y += card.height + gap;
  }

  if (record.length === 0) {
    ctx.fillStyle = '#5d6779';
    ctx.font = font(700, 32);
    ctx.fillText(c.empty, PAD, y + 20);
  }

  // Footer.
  ctx.fillStyle = '#101828';
  ctx.font = font(800, 34);
  ctx.drawImage(party, PAD, H - footerH + 34, 48, 48);
  ctx.fillText(c.imageFooter, PAD + 62, H - footerH + 40);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('toBlob failed'))),
      'image/png',
    );
  });
}

/** Share to the photo library on phones (Web Share with files), download elsewhere. */
export async function saveRecordImage(
  blob: Blob,
  roomCode: string,
): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const filename = studentCopy.misc.imageName(isoDate(), roomCode);
  const file = new File([blob], filename, { type: 'image/png' });
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  // `in` checks: older browsers have neither method, whatever the DOM typings say.
  const canShareFiles =
    'share' in navigator && 'canShare' in navigator && navigator.canShare({ files: [file] });
  if (coarse && canShareFiles) {
    try {
      await navigator.share({ files: [file], title: studentCopy.record.imageTitle });
      return 'shared';
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return 'cancelled';
      // Fall through to a download if sharing failed for another reason.
    }
  }
  downloadBlob(blob, filename);
  return 'downloaded';
}
