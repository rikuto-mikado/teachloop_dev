import { ChevronDown } from 'lucide-react';
import { Glyph, MoodFace } from '@/components/icons/Glyph';
import { Card } from '@/components/ui/Card';
import { Popover } from '@/components/ui/Popover';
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

const TILE: Record<BarSegment['key'], string> = {
  ok: 'bg-ok-soft ring-ok/25 hover:ring-ok/60',
  unsure: 'bg-unsure-soft ring-unsure/25 hover:ring-unsure/60',
  help: 'bg-help-soft ring-help/25 hover:ring-help/60',
  none: 'bg-surface ring-line hover:ring-line-strong',
};

/**
 * The answers of this question while groups are teaching, compact for the sidebar: the
 * same counts and bar as the full live stats; each tile opens its names in a floating list
 * (nothing is lost, the layout never moves).
 */
export function StatsCompact({ view, className }: { view: TeacherView; className?: string }) {
  const s = hostCopy.stats;
  const answered = view.totalAnswered;
  const segments = barSegments(view);
  const tiles = [
    { key: 'ok', label: s.segOk, names: view.okNames, title: s.boxOk(view.okNames.length) },
    {
      key: 'unsure',
      label: s.segUnsure,
      names: view.unsureNames,
      title: s.boxUnsure(view.unsureNames.length),
    },
    {
      key: 'help',
      label: s.segHelp,
      names: view.helpNames,
      title: s.boxHelp(view.helpNames.length),
    },
    {
      key: 'none',
      label: s.noneShort,
      names: view.unansweredNames,
      title: s.boxNone(view.unansweredNames.length),
    },
  ] as const;

  return (
    <Card variant="glass" className={cn('p-3.5 lg:short:p-3', className)}>
      <p className="flex items-baseline gap-x-1 px-0.5 font-bold text-ink-2" aria-live="polite">
        {s.answered}
        <span className="tnum text-3xl leading-none font-extrabold text-brand">{answered}</span>
        <span className="text-sm">{s.joined}</span>
        <span className="tnum text-lg font-extrabold text-ink">{view.totalJoined}</span>
        <span className="text-sm">{s.peopleSuffix}</span>
      </p>
      <div
        className="mt-2.5 flex h-3 w-full overflow-hidden rounded-full bg-surface-3 lg:short:mt-2"
        role="img"
        aria-label={hostCopy.misc.segmentsAria(segments)}
      >
        {segments.map((seg) => (
          <div
            key={seg.key}
            className={cn(
              'h-full transition-[width] duration-500 ease-(--ease-out-soft)',
              SEG[seg.key],
            )}
            style={{ width: `${seg.width}%` }}
          />
        ))}
      </div>
      <div className="mt-2.5 grid grid-cols-2 gap-1.5 lg:short:mt-2">
        {tiles.map((tile) => (
          <Popover
            key={tile.key}
            label={tile.title}
            width={300}
            align="start"
            trigger={(props) => (
              <button
                type="button"
                {...props}
                className={cn(
                  'flex h-12 min-w-0 items-center gap-2 rounded-md pr-2 pl-2 text-left ring-1 transition-shadow ring-inset lg:short:h-11',
                  TILE[tile.key],
                )}
              >
                {tile.key === 'none' ? (
                  <Glyph name="hourglass" className="size-6 shrink-0 text-muted" />
                ) : (
                  <MoodFace mood={tile.key} className="size-7 shrink-0" />
                )}
                <span className="flex min-w-0 flex-1 flex-col leading-tight">
                  <span className="truncate text-xs font-bold text-ink-2">{tile.label}</span>
                  <span className="tnum text-[15px] font-extrabold text-ink">
                    {tile.names.length}
                    <span className="ml-0.5 text-xs font-bold">{hostCopy.misc.peopleUnit}</span>
                    {tile.key !== 'none' ? (
                      <span className="ml-1 text-xs font-bold text-muted">
                        {pctOfAnswered(tile.names.length, answered)}%
                      </span>
                    ) : null}
                  </span>
                </span>
                <ChevronDown className="size-4 shrink-0 text-faint" aria-hidden="true" />
              </button>
            )}
          >
            <p className="tnum px-1 text-sm font-extrabold text-ink">{tile.title}</p>
            {tile.names.length === 0 ? (
              <p className="mt-2 px-1 pb-1 text-sm text-faint">{s.none}</p>
            ) : (
              <ul className="mt-2 flex max-h-64 flex-wrap gap-1.5 overflow-y-auto px-1 pb-1">
                {tile.names.map((name, i) => (
                  <li
                    key={`${name}-${i}`}
                    className="rounded-full bg-surface-2 px-2.5 py-0.5 text-sm font-bold text-ink ring-1 ring-line"
                  >
                    <PrivateName>{name}</PrivateName>
                  </li>
                ))}
              </ul>
            )}
          </Popover>
        ))}
      </div>
    </Card>
  );
}
