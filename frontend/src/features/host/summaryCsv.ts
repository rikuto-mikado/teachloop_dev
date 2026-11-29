import type { Choice, SessionSummary } from '@/types/protocol';
import { pctOfAnswered, recheckTotals } from './logic';

const CHOICE_TEXT: Record<Choice, string> = {
  ok: 'わかった',
  unsure: 'だいたいOK',
  help: '教えて',
};

/**
 * One CSV cell. Quoted always; and cells that a spreadsheet would run as a formula
 * (=, +, -, @, tab, CR — e.g. a student named "=HYPERLINK(…)") get a leading apostrophe.
 */
export function csvCell(value: string | number): string {
  let text = String(value);
  // A lone "-" (our "no answer" placeholder) is not a formula; "-1+1" is.
  if (typeof value === 'string' && /^(?:[=+@\t\r]|-.)/s.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

function row(cells: (string | number)[]): string {
  return cells.map(csvCell).join(',');
}

/** The end-of-class summary as CSV (UTF-8 with BOM, CRLF), so Excel opens Japanese correctly. */
export function summaryCsv(
  summary: SessionSummary,
  meta: { roomCode: string; date: string },
): string {
  // もう一回チェック columns only when it was used, so other classes' CSVs stay as before.
  const recheck = recheckTotals(summary).answered > 0;
  const choiceText = (first: Choice | null, after: Choice | null) =>
    first ? (after ? `${CHOICE_TEXT[first]}→${CHOICE_TEXT[after]}` : CHOICE_TEXT[first]) : '-';
  const lines: string[] = [
    row(['TeachLoop 授業のまとめ']),
    row(['日付', meta.date]),
    row(['部屋番号', meta.roomCode]),
    row(['参加人数', summary.totalJoined]),
    row(['実施した問題数', summary.roundCount]),
    '',
    row([
      '問題',
      '回答人数',
      'わかった',
      'だいたいOK',
      '教えて',
      'わかった率',
      '教え合い完了',
      ...(recheck ? ['もう一回チェック回答', '理解が深まった（わかった以外の人のうち）'] : []),
    ]),
    ...summary.rounds.map((r) =>
      row([
        r.title,
        r.answered,
        r.ok,
        r.unsure,
        r.help,
        r.answered > 0 ? `${pctOfAnswered(r.ok, r.answered)}%` : '-',
        r.groupCount > 0 ? `${r.doneCount} / ${r.groupCount}` : '-',
        ...(recheck
          ? [r.rechecked, r.couldImprove > 0 ? `${r.improved} / ${r.couldImprove}` : '-']
          : []),
      ]),
    ),
    '',
    row(['名前', ...summary.rounds.map((r) => r.title)]),
    ...summary.students.map((s) =>
      row([s.name, ...s.choices.map((c, i) => choiceText(c, s.rechecks[i] ?? null))]),
    ),
  ];
  const BOM = '\uFEFF';
  return `${BOM}${lines.join('\r\n')}\r\n`;
}
