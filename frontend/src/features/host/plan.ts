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
 * Pasted text → one title per line. Handles lists copied from a document or spreadsheet:
 * bullets / numbering ("1.", "1)", "・", "-", "第1問：" stays as typed) are stripped.
 */
export function splitPastedTitles(text: string): string[] {
  return text
    .split(/\r\n|\r|\n/)
    .map((line) =>
      line.replace(/^\s*(?:[-*•・●○◦]|\d{1,2}[.)．、]|[（(]\d{1,2}[)）])\s*/, '').trim(),
    )
    .filter(Boolean);
}

/** Questions not asked yet, in plan order. */
export function upcoming(plan: PlanItem[]): PlanItem[] {
  return plan.filter((p) => p.usedInRound === null);
}
