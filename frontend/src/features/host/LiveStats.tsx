import { Card } from '@/components/ui/Card';
import { Glyph, MoodFace } from '@/components/icons/Glyph';
import { cn } from '@/lib/cn';
import type { TeacherView } from '@/types/protocol';
import { hostCopy } from './copy';
import { barSegments, pctOfAnswered, type BarSegment } from './logic';
import { PrivateName } from './privacy';

const SEG: Record<BarSegment['key'], string> = {
  ok: 'bg-ok text-white',
  unsure: 'bg-unsure text-white',
  help: 'bg-help text-white',
  none: 'bg-none text-white',
};

const BOX = {
  ok: 'bg-ok-soft/60 ring-ok/30',
  unsure: 'bg-unsure-soft/60 ring-unsure/30',
  help: 'bg-help-soft/60 ring-help/30',
  none: 'bg-surface-2 ring-line',
} as const;

export function LiveStats({ view, className }: { view: TeacherView; className?: string }) {
  const s = hostCopy.stats;
  const answered = view.totalAnswered;
  const segments = barSegments(view);
  const boxes = [
    {
      key: 'ok',
      title: s.boxOk(view.okNames.length),
      pct: pctOfAnswered(view.okNames.length, answered),
      names: view.okNames,
    },
    {
      key: 'unsure',
      title: s.boxUnsure(view.unsureNames.length),
      pct: pctOfAnswered(view.unsureNames.length, answered),
      names: view.unsureNames,
    },
    {
      key: 'help',
      title: s.boxHelp(view.helpNames.length),
      pct: pctOfAnswered(view.helpNames.length, answered),
      names: view.helpNames,
    },
    {
      key: 'none',
      title: s.boxNone(view.unansweredNames.length),
      pct: null,
      names: view.unansweredNames,
    },
  ] as const;

  return (
    // Wide screens: fills the height left under the control bar; each list scrolls inside
    // its own column, so the card keeps one shape however many answers come in.
    <Card className={cn('flex flex-col p-5 sm:p-6', className)}>
      <p
        className="flex flex-wrap items-baseline gap-x-1 text-lg font-bold text-ink-2"
        aria-live="polite"
      >
        {s.answered}
        <span className="tnum text-5xl font-extrabold text-brand">{answered}</span>
        {s.joined}
        <span className="tnum text-2xl font-extrabold text-ink">{view.totalJoined}</span>
        {s.peopleSuffix}
      </p>

      <div
        className="mt-4 flex h-12 w-full overflow-hidden rounded-md bg-surface-3"
        role="img"
        aria-label={segments.map((seg) => `${seg.key}: ${seg.count}人`).join('、')}
      >
        {segments.map((seg) => (
          <div
            key={seg.key}
            className={cn(
              'flex items-center justify-center overflow-hidden text-sm font-extrabold whitespace-nowrap transition-[width] duration-500 ease-(--ease-out-soft)',
              SEG[seg.key],
            )}
            style={{ width: `${seg.width}%` }}
          >
            <span className="tnum hidden px-1 sm:inline">{seg.text}</span>
            <span className="tnum px-0.5 text-xs sm:hidden">{seg.short}</span>
          </div>
        ))}
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:min-h-0 lg:flex-1 lg:grid-rows-[minmax(0,1fr)_minmax(0,1fr)] xl:grid-cols-4 xl:grid-rows-[minmax(0,1fr)]">
        {boxes.map((box) => (
          <section
            key={box.key}
            className={cn('flex min-h-0 flex-col rounded-lg p-4 ring-1 ring-inset', BOX[box.key])}
          >
            <h3 className="tnum flex flex-wrap items-center gap-x-2 text-[15px] font-extrabold text-ink">
              {box.key === 'none' ? (
                <Glyph name="hourglass" className="size-6 text-muted" />
              ) : (
                <MoodFace mood={box.key} className="size-7" />
              )}
              {box.title}
              {box.pct !== null ? (
                <span className="ml-1.5 font-semibold text-muted">{box.pct}%</span>
              ) : null}
            </h3>
            {box.names.length === 0 ? (
              <p className="mt-2 text-sm text-faint">{s.none}</p>
            ) : (
              <ul className="-mx-1 mt-2.5 flex min-h-0 flex-wrap content-start gap-1.5 overflow-y-auto overscroll-contain px-1 pb-1">
                {box.names.map((name, i) => (
                  <li
                    key={`${name}-${i}`}
                    className="animate-fade-up rounded-full bg-surface px-3 py-1 text-sm font-bold text-ink shadow-soft ring-1 ring-line"
                  >
                    <PrivateName>{name}</PrivateName>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>
    </Card>
  );
}
