import type { Choice, SessionSummary } from '@/types/protocol';
import { pctOfAnswered, recheckTotals } from './logic';
import { hostCopy } from './copy';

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
  const t = hostCopy.csv;
  const choiceText = (first: Choice | null, after: Choice | null) =>
    first ? (after ? `${t.choice[first]}→${t.choice[after]}` : t.choice[first]) : '-';
  const lines: string[] = [
    row([t.title]),
    row([t.date, meta.date]),
    row([t.roomCode, meta.roomCode]),
    row([t.joined, summary.totalJoined]),
    row([t.rounds, summary.roundCount]),
    '',
    row([...t.columns, ...(recheck ? t.recheckColumns : [])]),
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
    row([t.name, ...summary.rounds.map((r) => r.title)]),
    ...summary.students.map((s) =>
      row([s.name, ...s.choices.map((c, i) => choiceText(c, s.rechecks[i] ?? null))]),
    ),
  ];
  const BOM = '\uFEFF';
  return `${BOM}${lines.join('\r\n')}\r\n`;
}
