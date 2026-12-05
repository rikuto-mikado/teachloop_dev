import { useContext, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { Glyph, MoodFace } from '@/components/icons/Glyph';
import { Button } from '@/components/ui/Button';
import { Card, SectionTitle } from '@/components/ui/Card';
import { useFeedback } from '@/components/ui/feedback-context';
import { cn } from '@/lib/cn';
import { downloadBlob, isoDate, jpDate } from '@/lib/download';
import type { Choice, SessionSummary as Summary } from '@/types/protocol';
import { hostCopy } from './copy';
import { averageOkRate, doneCell, pctOfAnswered, recheckTotals } from './logic';
import { MaskedName } from './privacy';
import { PrivacyContext } from './privacy-context';
import { summaryCsv } from './summaryCsv';
import { commonCopy } from '@/lib/commonCopy';

const CHOICE_CELL: Record<Choice, string> = {
  ok: 'bg-ok-soft text-ok-ink',
  unsure: 'bg-unsure-soft text-unsure-ink',
  help: 'bg-help-soft text-help-ink',
};

export function SessionSummary({
  summary,
  roomCode,
  recheckEnabled,
}: {
  summary: Summary;
  roomCode: string;
  /** もう一回チェック is on: show its columns even when nobody answered it yet. */
  recheckEnabled: boolean;
}) {
  const c = hostCopy.summary;
  const { toast } = useFeedback();
  // Names open hidden: the summary appears the moment the class ends, often on the
  // projector. The header's projector mode, when on, keeps them hidden regardless.
  const projector = useContext(PrivacyContext);
  const [revealed, setRevealed] = useState(false);
  const masked = projector || !revealed;
  const recheck = recheckTotals(summary);
  const showRecheck = recheckEnabled || recheck.answered > 0;
  const kpis: { label: string; value: string; glyph?: 'trendUp' }[] = [
    { label: c.joined, value: String(summary.totalJoined) },
    { label: c.rounds, value: String(summary.roundCount) },
    { label: c.okRate, value: averageOkRate(summary) },
  ];
  if (showRecheck)
    kpis.push({
      label: c.recheckKpi,
      value:
        recheck.couldImprove > 0 ? c.recheckKpiValue(recheck.improved, recheck.couldImprove) : '-',
      glyph: 'trendUp',
    });
  const columns = showRecheck ? [...c.columns, c.recheckColumn] : c.columns;

  const download = () => {
    const date = isoDate();
    const csv = summaryCsv(summary, { roomCode, date });
    downloadBlob(
      new Blob([csv], { type: 'text/csv;charset=utf-8' }),
      hostCopy.misc.csvName(date, roomCode),
    );
    toast(c.downloaded, 'success');
  };

  return (
    <Card className="p-5 sm:p-6 print:p-0 print:shadow-none print:ring-0">
      <p className="mb-4 hidden text-sm font-bold print:block">
        {c.printTitle(jpDate())}
        {commonCopy.sep}
        {commonCopy.roomShort(roomCode)}
      </p>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SectionTitle>
          <Glyph name="chart" className="size-6 text-brand" />
          {c.title}
        </SectionTitle>
        {/* Phones: side by side only when both labels fit (430 px), otherwise stacked full
            width. Two forced columns from 370 px squeezed the labels out of their buttons. */}
        <div className="flex w-full flex-wrap gap-2 *:flex-[1_1_auto] sm:w-auto sm:*:flex-none print:hidden">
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
      {summary.openRecheck && summary.openRecheck.answered < summary.openRecheck.asked ? (
        <div
          className="mt-4 flex items-start gap-3 rounded-lg bg-brand-soft/70 px-4 py-3 ring-1 ring-brand/20 ring-inset print:hidden"
          aria-live="polite"
        >
          <Glyph name="recheck" className="mt-0.5 size-5 shrink-0 text-brand" />
          <p className="min-w-0 text-sm">
            <b className="tnum block font-extrabold wrap-anywhere text-brand-ink">
              {c.openRecheck(
                summary.openRecheck.title,
                summary.openRecheck.answered,
                summary.openRecheck.asked,
              )}
            </b>
            <span className="text-muted">{c.openRecheckSub}</span>
          </p>
        </div>
      ) : null}
      <dl
        className={cn(
          'mt-4 grid gap-2 sm:gap-3',
          kpis.length === 4 ? 'grid-cols-2 md:grid-cols-4' : 'grid-cols-3',
        )}
      >
        {kpis.map((kpi) => (
          <div
            key={kpi.label}
            className={cn(
              'flex flex-col-reverse rounded-lg px-2 py-3 text-center ring-1 ring-inset sm:px-5 sm:py-4',
              kpi.glyph ? 'bg-ok-soft/70 ring-ok/20' : 'bg-brand-soft/60 ring-brand/15',
            )}
          >
            <dt className="flex items-center justify-center gap-1 text-[11px] leading-tight font-bold text-muted sm:text-sm">
              {kpi.glyph ? <Glyph name={kpi.glyph} className="size-4 text-ok sm:size-5" /> : null}
              {kpi.label}
            </dt>
            <dd
              className={cn(
                'tnum text-2xl font-extrabold sm:text-4xl',
                kpi.glyph ? 'text-ok-ink' : 'text-brand-ink',
              )}
            >
              {kpi.value}
            </dd>
          </div>
        ))}
      </dl>
      {showRecheck ? (
        <p className="mt-2 flex gap-1.5 text-xs leading-relaxed text-muted sm:text-[13px]">
          <Glyph name="info" className="mt-0.5 size-4 shrink-0 text-faint" />
          {c.recheckNote}
        </p>
      ) : null}

      {/* `relative` on both table frames: an absolutely positioned descendant (the sr-only
          label in RecheckAfter) otherwise takes the page as its containing block, escapes the
          sideways scroll, and widens the whole page on phones (a blank area to the right). */}
      <div className="relative mt-5 overflow-x-auto rounded-lg ring-1 ring-line print:overflow-visible">
        <table
          className={cn(
            'w-full border-collapse text-[15px] print:min-w-0',
            showRecheck ? 'min-w-[48rem]' : 'min-w-[40rem]',
          )}
        >
          <thead>
            <tr className="bg-surface-2 text-left text-sm text-muted">
              {columns.map((col, i) => {
                const mood = (['ok', 'unsure', 'help'] as const)[i - 2];
                return (
                  <th key={col} scope="col" className="px-4 py-3 font-bold whitespace-nowrap">
                    <span className="inline-flex items-center gap-1.5">
                      {mood ? <MoodFace mood={mood} className="size-5" /> : null}
                      {col === c.recheckColumn ? (
                        <Glyph name="recheck" className="size-5 text-brand" />
                      ) : null}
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
                <td colSpan={columns.length} className="px-4 py-8 text-center text-faint">
                  {c.empty}
                </td>
              </tr>
            ) : (
              summary.rounds.map((r) => (
                <tr key={r.round} className="tnum border-t border-line">
                  <th scope="row" className="px-4 py-3 text-left font-bold break-words text-ink">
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
                  {showRecheck ? (
                    <td className="px-4 py-3 whitespace-nowrap">
                      {r.rechecked > 0 ? (
                        <span
                          className="flex flex-col leading-tight"
                          aria-label={c.recheckCellAria(r.improved, r.couldImprove, r.rechecked)}
                        >
                          <span className="inline-flex items-center gap-1 font-extrabold text-ok-ink">
                            <Glyph name="trendUp" className="size-4" />
                            {r.couldImprove > 0
                              ? c.recheckKpiValue(r.improved, r.couldImprove)
                              : '-'}
                          </span>
                          <small className="text-xs text-muted">
                            {c.recheckCellSub(r.rechecked)}
                          </small>
                        </span>
                      ) : (
                        <span className="text-faint">-</span>
                      )}
                    </td>
                  ) : null}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {summary.rounds.length > 0 && summary.students.length > 0 ? (
        <section className="mt-7 print:break-before-auto">
          <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2.5">
            <div className="min-w-0 flex-[1_1_18rem]">
              <h3 className="text-base font-extrabold text-ink">{c.studentsTitle}</h3>
              <p className="mt-1 text-sm text-muted">
                {c.studentsNote}
                {showRecheck ? `${commonCopy.sentenceGap}${c.recheckArrowNote}` : null}
              </p>
            </div>
            {projector ? (
              <span className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-surface-2 px-3 text-xs font-bold text-muted ring-1 ring-line ring-inset print:hidden">
                <Glyph name="eyeOff" className="size-4 shrink-0" />
                {c.namesHiddenByPrivacy}
              </span>
            ) : (
              <NamesToggle on={revealed} onChange={setRevealed} />
            )}
          </div>
          {/* Horizontal scroll only (many questions); the page itself scrolls the rows. A
              height cap here nested a second vertical scroll, and WebKit's max-height +
              overflow + sticky-table bug grew the document by the unclipped table height
              (a blank gap below the card). Only the name column sticks, for sideways scroll. */}
          <div className="relative mt-3 overflow-x-auto rounded-lg ring-1 ring-line print:overflow-visible">
            <table className="w-full border-collapse text-sm">
              <thead className="bg-surface-2">
                <tr className="text-left text-muted">
                  <th
                    scope="col"
                    className="sticky left-0 z-10 bg-surface-2 px-4 py-2.5 font-bold whitespace-nowrap"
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
                      <MaskedName name={s.name} masked={masked} hiddenLabel={c.nameHidden} />
                    </th>
                    {s.choices.map((choice, ci) => (
                      <td key={ci} className="px-3 py-1.5">
                        {choice ? (
                          <span className="inline-flex items-center gap-1 whitespace-nowrap">
                            <span
                              className={cn(
                                'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-extrabold',
                                CHOICE_CELL[choice],
                              )}
                            >
                              <MoodFace mood={choice} className="size-4" />
                              {c.choiceLabel[choice]}
                            </span>
                            <RecheckAfter value={s.rechecks[ci] ?? null} />
                          </span>
                        ) : (
                          <span
                            className="px-2.5 text-faint"
                            aria-label={hostCopy.misc.noAnswerAria}
                          >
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

/** "Show names" with a small switch, so its state reads at a glance (aria-pressed). */
function NamesToggle({ on, onChange }: { on: boolean; onChange: (on: boolean) => void }) {
  const c = hostCopy.summary;
  return (
    <button
      type="button"
      aria-pressed={on}
      title={c.showNamesHint}
      onClick={() => onChange(!on)}
      className={cn(
        'group inline-flex h-9 shrink-0 items-center gap-2 rounded-full pr-2 pl-3 text-sm font-extrabold ring-1 transition-[background-color,color,box-shadow,transform] duration-(--duration-base) ease-(--ease-out-soft) ring-inset active:scale-[0.97] print:hidden',
        on
          ? 'bg-brand-soft text-brand-ink ring-brand/30'
          : 'bg-surface text-ink-2 shadow-soft ring-line-strong hover:bg-surface-2 hover:text-ink',
      )}
    >
      <Glyph name={on ? 'eye' : 'eyeOff'} className="size-4 shrink-0" />
      {c.showNames}
      <span
        aria-hidden="true"
        className={cn(
          'relative ml-0.5 h-5 w-8.5 shrink-0 rounded-full transition-colors duration-(--duration-base)',
          on ? 'bg-brand' : 'bg-line-strong',
        )}
      >
        <span
          className={cn(
            'absolute top-0.5 left-0.5 size-4 rounded-full bg-white shadow-soft transition-transform duration-(--duration-base) ease-(--ease-out-soft)',
            on && 'translate-x-3.5',
          )}
        />
      </span>
    </button>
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

/** "→ (face) わかった": the もう一回チェック answer next to the first one. */
function RecheckAfter({ value }: { value: Choice | null }) {
  if (!value) return null;
  const c = hostCopy.summary;
  return (
    <>
      <span className="text-xs font-extrabold text-faint" aria-hidden="true">
        →
      </span>
      <span
        className={cn(
          // relative: anchors the sr-only label to the pill itself.
          'relative inline-flex items-center gap-1 rounded-full py-1 pr-2.5 pl-1.5 text-xs font-extrabold ring-1 ring-current/20 ring-inset',
          CHOICE_CELL[value],
        )}
      >
        <span className="sr-only">
          {c.recheckColumn}
          {commonCopy.colon}
        </span>
        <MoodFace mood={value} className="size-4" />
        {c.recheckLabel[value]}
      </span>
    </>
  );
}
