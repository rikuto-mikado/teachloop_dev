import { Download, Printer } from 'lucide-react';
import { Glyph, MoodFace } from '@/components/icons/Glyph';
import { Button } from '@/components/ui/Button';
import { Card, SectionTitle } from '@/components/ui/Card';
import { useFeedback } from '@/components/ui/feedback-context';
import { cn } from '@/lib/cn';
import { downloadBlob, isoDate, jpDate } from '@/lib/download';
import type { Choice, SessionSummary as Summary } from '@/types/protocol';
import { hostCopy } from './copy';
import { averageOkRate, doneCell, pctOfAnswered } from './logic';
import { PrivateName } from './privacy';
import { summaryCsv } from './summaryCsv';

const CHOICE_CELL: Record<Choice, string> = {
  ok: 'bg-ok-soft text-ok-ink',
  unsure: 'bg-unsure-soft text-unsure-ink',
  help: 'bg-help-soft text-help-ink',
};

export function SessionSummary({ summary, roomCode }: { summary: Summary; roomCode: string }) {
  const c = hostCopy.summary;
  const { toast } = useFeedback();
  const kpis = [
    { label: c.joined, value: String(summary.totalJoined) },
    { label: c.rounds, value: String(summary.roundCount) },
    { label: c.okRate, value: averageOkRate(summary) },
  ];

  const download = () => {
    const date = isoDate();
    const csv = summaryCsv(summary, { roomCode, date });
    downloadBlob(
      new Blob([csv], { type: 'text/csv;charset=utf-8' }),
      `TeachLoop_まとめ_${date}_${roomCode}.csv`,
    );
    toast(c.downloaded, 'success');
  };

  return (
    <Card className="p-5 sm:p-6 print:p-0 print:shadow-none print:ring-0">
      <p className="mb-4 hidden text-sm font-bold print:block">
        {c.printTitle(jpDate())}・部屋 {roomCode}
      </p>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SectionTitle>
          <Glyph name="chart" className="size-6 text-brand" />
          {c.title}
        </SectionTitle>
        <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto print:hidden">
          <Button
            size="sm"
            variant="secondary"
            onClick={download}
            icon={<Download aria-hidden="true" />}
            title={c.downloadHint}
          >
            {c.download}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => window.print()}
            icon={<Printer aria-hidden="true" />}
          >
            {c.print}
          </Button>
        </div>
      </div>
      <dl className="mt-4 grid grid-cols-3 gap-2 sm:gap-3">
        {kpis.map((kpi) => (
          <div
            key={kpi.label}
            className="flex flex-col-reverse rounded-lg bg-brand-soft/60 px-2 py-3 text-center ring-1 ring-brand/15 ring-inset sm:px-5 sm:py-4"
          >
            <dt className="text-[11px] leading-tight font-bold text-muted sm:text-sm">
              {kpi.label}
            </dt>
            <dd className="tnum text-2xl font-extrabold text-brand-ink sm:text-4xl">{kpi.value}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-5 overflow-x-auto rounded-lg ring-1 ring-line print:overflow-visible">
        <table className="w-full min-w-[40rem] border-collapse text-[15px] print:min-w-0">
          <thead>
            <tr className="bg-surface-2 text-left text-sm text-muted">
              {c.columns.map((col, i) => {
                const mood = (['ok', 'unsure', 'help'] as const)[i - 2];
                return (
                  <th key={col} scope="col" className="px-4 py-3 font-bold whitespace-nowrap">
                    <span className="inline-flex items-center gap-1.5">
                      {mood ? <MoodFace mood={mood} className="size-5" /> : null}
                      {col}
                    </span>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {summary.rounds.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-faint">
                  {c.empty}
                </td>
              </tr>
            ) : (
              summary.rounds.map((r) => (
                <tr key={r.round} className="tnum border-t border-line">
                  <th scope="row" className="px-4 py-3 text-left font-bold break-all text-ink">
                    {r.title}
                  </th>
                  <td className="px-4 py-3 whitespace-nowrap">
                    {r.answered}
                    {c.answeredSuffix}
                  </td>
                  <CountCell n={r.ok} total={r.answered} />
                  <CountCell n={r.unsure} total={r.answered} />
                  <CountCell n={r.help} total={r.answered} />
                  <td className="px-4 py-3 whitespace-nowrap">{doneCell(r)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {summary.rounds.length > 0 && summary.students.length > 0 ? (
        <section className="mt-7 print:break-before-auto">
          <h3 className="text-base font-extrabold text-ink">{c.studentsTitle}</h3>
          <p className="mt-1 text-sm text-muted">{c.studentsNote}</p>
          <div className="mt-3 max-h-[28rem] overflow-auto rounded-lg ring-1 ring-line print:max-h-none print:overflow-visible">
            <table className="w-full border-collapse text-sm">
              <thead className="sticky top-0 z-10 bg-surface-2">
                <tr className="text-left text-muted">
                  <th
                    scope="col"
                    className="sticky left-0 bg-surface-2 px-4 py-2.5 font-bold whitespace-nowrap"
                  >
                    {c.studentColumn}
                  </th>
                  {summary.rounds.map((r, i) => (
                    <th
                      key={r.round}
                      scope="col"
                      title={r.title}
                      className="max-w-40 px-3 py-2.5 font-bold"
                    >
                      <span className="tnum block text-xs text-faint">#{i + 1}</span>
                      <span className="block truncate">{r.title}</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {summary.students.map((s, si) => (
                  <tr key={`${s.name}-${si}`} className="border-t border-line">
                    <th
                      scope="row"
                      className="sticky left-0 max-w-48 bg-surface px-4 py-2 text-left font-bold text-ink"
                    >
                      <PrivateName className="block truncate">{s.name}</PrivateName>
                    </th>
                    {s.choices.map((choice, ci) => (
                      <td key={ci} className="px-3 py-1.5">
                        {choice ? (
                          <span
                            className={cn(
                              'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-extrabold whitespace-nowrap',
                              CHOICE_CELL[choice],
                            )}
                          >
                            <MoodFace mood={choice} className="size-4" />
                            {c.choiceLabel[choice]}
                          </span>
                        ) : (
                          <span className="px-2.5 text-faint" aria-label="未回答">
                            {c.noAnswer}
                          </span>
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}
    </Card>
  );
}

function CountCell({ n, total }: { n: number; total: number }) {
  return (
    <td className="px-4 py-3 whitespace-nowrap">
      {n}
      {total > 0 ? <small className="ml-1 text-muted">({pctOfAnswered(n, total)}%)</small> : null}
    </td>
  );
}
