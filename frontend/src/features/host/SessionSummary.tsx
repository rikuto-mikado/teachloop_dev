import { Card, SectionTitle } from '@/components/ui/Card';
import type { SessionSummary as Summary } from '@/types/protocol';
import { hostCopy } from './copy';
import { averageOkRate, doneCell, pctOfAnswered } from './logic';

export function SessionSummary({ summary }: { summary: Summary }) {
  const c = hostCopy.summary;
  const kpis = [
    { label: c.joined, value: String(summary.totalJoined) },
    { label: c.rounds, value: String(summary.roundCount) },
    { label: c.okRate, value: averageOkRate(summary) },
  ];
  return (
    <Card className="p-5 sm:p-6">
      <SectionTitle>{c.title}</SectionTitle>
      <dl className="mt-4 grid gap-3 sm:grid-cols-3">
        {kpis.map((kpi) => (
          <div
            key={kpi.label}
            className="flex flex-col-reverse rounded-lg bg-brand-soft/60 px-5 py-4 text-center ring-1 ring-brand/15 ring-inset"
          >
            <dt className="text-sm font-bold text-muted">{kpi.label}</dt>
            <dd className="tnum text-4xl font-extrabold text-brand-ink">{kpi.value}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-5 overflow-x-auto rounded-lg ring-1 ring-line">
        <table className="w-full min-w-[40rem] border-collapse text-[15px]">
          <thead>
            <tr className="bg-surface-2 text-left text-sm text-muted">
              {c.columns.map((col) => (
                <th key={col} scope="col" className="px-4 py-3 font-bold whitespace-nowrap">
                  {col}
                </th>
              ))}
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
