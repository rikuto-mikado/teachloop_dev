import type { PlanItem } from '@/types/protocol';

/** Client-generated plan item id (the server only validates its shape). */
export function newPlanItemId(): string {
  const random =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 12)
      : Math.random().toString(36).slice(2, 14);
  return `q${random}`;
}

/**
 * Every way a line can end in pasted text: CRLF / CR / LF, plus the soft breaks that Word,
 * Google Docs, Notion, PDFs and notes apps put in plain text (U+2028 line separator, U+2029
 * paragraph separator, vertical tab, form feed, NEL).
 */
const LINE_BREAK = /\r\n|[\n\r\v\f\u0085\u2028\u2029]/;

/** Leading list markers: bullets, "1." / "1)" / "1、" / "(1)" / "①" numbering. */
const LIST_MARKER = /^\s*(?:[-*•・●○◦▪▫■□◆◇‣⁃–—]|\d{1,2}[.)．、]|[（(]\d{1,2}[)）]|[①-⑳])\s*/;

/** Every line break of any kind → a space (text for a single-line field). */
export function toSingleLine(text: string): string {
  return text.replace(new RegExp(LINE_BREAK.source, 'g'), ' ');
}

/** Whether text contains a line break of any kind (see `LINE_BREAK`). */
export function hasLineBreak(text: string): boolean {
  return LINE_BREAK.test(text);
}

/**
 * Pasted text → one title per line. Handles lists copied from a document or spreadsheet:
 * bullets / numbering ("1.", "1)", "・", "-", "①", "第1問：" stays as typed) are stripped.
 */
export function splitPastedTitles(text: string): string[] {
  return text
    .split(LINE_BREAK)
    .map((line) => line.replace(LIST_MARKER, '').trim())
    .filter(Boolean);
}

/** Elements that start a new line when rendered (what a list or a document copies as). */
const BLOCK_TAGS = new Set([
  'ADDRESS',
  'ARTICLE',
  'ASIDE',
  'BLOCKQUOTE',
  'DD',
  'DIV',
  'DL',
  'DT',
  'FIGCAPTION',
  'FIGURE',
  'FOOTER',
  'H1',
  'H2',
  'H3',
  'H4',
  'H5',
  'H6',
  'HEADER',
  'HR',
  'LI',
  'MAIN',
  'NAV',
  'OL',
  'P',
  'PRE',
  'SECTION',
  'TABLE',
  'TBODY',
  'TR',
  'UL',
]);

/**
 * Clipboard HTML → its text with one line per block (`<li>`, `<p>`, `<div>`, `<br>`, table
 * rows…). For pastes whose plain-text flavour lost its line breaks. Scripts never run and
 * nothing is rendered: the markup is only parsed into an inert document and read.
 */
export function htmlToText(html: string): string {
  if (typeof DOMParser === 'undefined') return '';
  const doc = new DOMParser().parseFromString(html, 'text/html');
  let out = '';
  const walk = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      // Source formatting whitespace (newlines between tags) is not a line break.
      out += (node.textContent ?? '').replace(/\s+/g, ' ');
      return;
    }
    if (!(node instanceof Element)) return;
    if (node.tagName === 'BR') {
      out += '\n';
      return;
    }
    if (node.tagName === 'SCRIPT' || node.tagName === 'STYLE' || node.tagName === 'TEMPLATE')
      return;
    const block = BLOCK_TAGS.has(node.tagName);
    if (block) out += '\n';
    node.childNodes.forEach(walk);
    if (block) out += '\n';
  };
  walk(doc.body);
  return out;
}

/**
 * The titles in a paste: the plain text split by line, or, when the plain text came through
 * as a single line, the lines of its HTML flavour (lists and paragraphs copied from Docs,
 * Notion or a web page). A single title comes back as one item.
 */
export function titlesFromClipboard(plain: string, html: string): string[] {
  const lines = splitPastedTitles(plain);
  if (lines.length > 1 || !html) return lines;
  const fromHtml = splitPastedTitles(htmlToText(html));
  return fromHtml.length > 1 ? fromHtml : lines;
}

/**
 * What one edit of a single-line field inserted: the text between the unchanged start and
 * end of `before` and `after` (e.g. a paste, or a mobile clipboard suggestion that never
 * fires a paste event).
 */
export function insertedText(before: string, after: string): string {
  let start = 0;
  const max = Math.min(before.length, after.length);
  while (start < max && before[start] === after[start]) start++;
  let end = 0;
  while (end < max - start && before[before.length - 1 - end] === after[after.length - 1 - end])
    end++;
  return after.slice(start, after.length - end);
}

/** Questions not asked yet, in plan order. */
export function upcoming(plan: PlanItem[]): PlanItem[] {
  return plan.filter((p) => p.usedInRound === null);
}
