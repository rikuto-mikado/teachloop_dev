import { Glyph, MoodFace } from '@/components/icons/Glyph';
import { cn } from '@/lib/cn';
import type { TeacherView } from '@/types/protocol';
import { hostCopy } from './copy';
import { barSegments, pctOfAnswered, type BarSegment } from './logic';
import { PrivateName } from './privacy';

const SEG: Record<BarSegment['key'], string> = {
  ok: 'bg-ok',
  unsure: 'bg-unsure',
  help: 'bg-help',
  none: 'bg-none',
};

/** A tiny stacked bar (the trigger of the breakdown): the answers at a glance. */
export function MiniAnswerBar({ view, className }: { view: TeacherView; className?: string }) {
  return (
    <span
      className={cn('flex h-1.5 overflow-hidden rounded-full bg-surface-3', className)}
      aria-hidden="true"
    >
      {barSegments(view).map((seg) => (
        <span key={seg.key} className={SEG[seg.key]} style={{ width: `${seg.width}%` }} />
      ))}
    </span>
  );
}

/**
 * The answers of this question, all in one floating panel (no nested popovers): the bar,
 * then each choice with its count, share and names.
 */
export function AnswersBreakdown({ view }: { view: TeacherView }) {
  const s = hostCopy.stats;
  const answered = view.totalAnswered;
  const segments = barSegments(view);
  const rows = [
    { key: 'ok', title: s.boxOk(view.okNames.length), names: view.okNames },
    { key: 'unsure', title: s.boxUnsure(view.unsureNames.length), names: view.unsureNames },
    { key: 'help', title: s.boxHelp(view.helpNames.length), names: view.helpNames },
    { key: 'none', title: s.boxNone(view.unansweredNames.length), names: view.unansweredNames },
  ] as const;
  return (
    <div>
      <p className="flex items-baseline gap-x-1 px-1 font-bold text-ink-2">
        {s.answered}
        <span className="tnum text-2xl leading-none font-extrabold text-ink">{answered}</span>
        <span className="text-sm">{s.joined}</span>
        <span className="tnum font-extrabold text-ink">{view.totalJoined}</span>
        <span className="text-sm">{s.peopleSuffix}</span>
      </p>
      <div
        className="mx-1 mt-2.5 flex h-2.5 overflow-hidden rounded-full bg-surface-3"
        role="img"
        aria-label={hostCopy.misc.segmentsAria(segments)}
      >
        {segments.map((seg) => (
          <div key={seg.key} className={SEG[seg.key]} style={{ width: `${seg.width}%` }} />
        ))}
      </div>
      <div className="mt-3 flex max-h-[min(60vh,26rem)] flex-col gap-1 overflow-y-auto overscroll-contain">
        {rows.map((row) => (
          <section key={row.key} className="rounded-md px-1 py-1.5">
            <h3 className="tnum flex items-center gap-2 text-sm font-extrabold text-ink">
              {row.key === 'none' ? (
                <Glyph name="hourglass" className="size-5 text-muted" />
              ) : (
                <MoodFace mood={row.key} className="size-6" />
              )}
              <span className="min-w-0 flex-1">{row.title}</span>
              {row.key !== 'none' ? (
                <span className="text-xs font-bold text-muted">
                  {pctOfAnswered(row.names.length, answered)}%
                </span>
              ) : null}
            </h3>
            {row.names.length > 0 ? (
              <ul className="mt-1.5 flex flex-wrap gap-1 pl-8">
                {row.names.map((name, i) => (
                  <li
                    key={`${name}-${i}`}
                    className="rounded-full bg-surface px-2.5 py-0.5 text-[13px] font-bold text-ink ring-1 ring-line"
                  >
                    <PrivateName>{name}</PrivateName>
                  </li>
                ))}
              </ul>
            ) : null}
          </section>
        ))}
      </div>
    </div>
  );
}
