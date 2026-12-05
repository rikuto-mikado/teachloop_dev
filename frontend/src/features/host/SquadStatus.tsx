import { ChevronDown } from 'lucide-react';
import type { ReactNode } from 'react';
import { GroupMarkBadge } from '@/components/group/GroupMarkBadge';
import { Glyph } from '@/components/icons/Glyph';
import { Card } from '@/components/ui/Card';
import { Popover } from '@/components/ui/Popover';
import { cn } from '@/lib/cn';
import { commonCopy } from '@/lib/commonCopy';
import type { GroupView } from '@/types/protocol';
import { hostCopy } from './copy';
import { groupLabel, squadSummary } from './logic';
import { PrivateName } from './privacy';

/**
 * おたすけ隊 at a glance: one line that never changes height — how many are on standby,
 * how many visits are under way, how many groups are still looking — with the details
 * (who is with which group, who is free) in a floating panel. Peer requests stay out of
 * the orange 先生をよぶ queue: they need no walk from the teacher.
 *
 * `inset`: the footer of the calls card (wide); otherwise its own bar (phones).
 */
export function SquadStatus({
  groups,
  serverNow,
  inset = false,
  className,
}: {
  groups: GroupView[];
  serverNow: number;
  inset?: boolean;
  className?: string;
}) {
  const s = hostCopy.squad;
  const { standby, helping, requests } = squadSummary(groups);
  const searching = requests.length;
  const trigger = (
    <Popover
      label={s.detailsTitle}
      width={360}
      trigger={(props) => (
        <button
          type="button"
          {...props}
          aria-label={s.summaryAria(standby.length, helping.length, searching)}
          className="group grid h-[3.75rem] w-full min-w-0 grid-cols-[auto_minmax(0,1fr)_auto] grid-rows-2 items-center gap-x-2.5 rounded-lg py-1 pr-2 pl-1.5 text-left transition-colors duration-(--duration-base) hover:bg-surface-2 aria-expanded:bg-surface-2"
        >
          <span className="row-span-2 grid size-8 place-items-center rounded-full bg-unsure-soft text-unsure-ink">
            <Glyph name="helper" className="size-[1.125rem]" />
          </span>
          {/* Two fixed rows — the name never gets squeezed by the chips, and the numbers
              change without the line ever moving. */}
          <span className="min-w-0 truncate text-sm leading-tight font-extrabold text-ink">
            {s.title}
          </span>
          <ChevronDown
            className="row-span-2 size-4 text-faint transition-transform duration-(--duration-base) group-aria-expanded:rotate-180"
            aria-hidden="true"
          />
          <span className="flex min-w-0 items-center gap-1" aria-hidden="true">
            <Stat label={s.standby} n={standby.length} tone="neutral" />
            <Stat label={s.helping} n={helping.length} tone="unsure" />
            <Stat label={s.searching} n={searching} tone="outline" />
          </span>
        </button>
      )}
    >
      <SquadDetails groups={groups} serverNow={serverNow} />
    </Popover>
  );
  if (inset)
    return (
      <div className={cn('mt-3 shrink-0 border-t border-line pt-2 lg:short:mt-2', className)}>
        {trigger}
      </div>
    );
  return (
    <Card variant="glass" className={cn('min-w-0 p-1.5 print:hidden', className)}>
      {trigger}
    </Card>
  );
}

function Stat({
  label,
  n,
  tone,
}: {
  label: string;
  n: number;
  tone: 'neutral' | 'unsure' | 'outline';
}) {
  return (
    <span
      className={cn(
        'tnum inline-flex h-6 items-center gap-1 rounded-full px-2 text-[11px] font-extrabold whitespace-nowrap',
        tone === 'neutral' && 'bg-surface-2 text-ink-2',
        tone === 'unsure' &&
          (n > 0 ? 'bg-unsure text-white dark:text-canvas' : 'bg-surface-2 text-faint'),
        tone === 'outline' &&
          (n > 0
            ? 'text-unsure-ink ring-1 ring-unsure/50 ring-inset'
            : 'text-faint ring-1 ring-line ring-inset'),
      )}
    >
      <span className="max-[359px]:hidden">{label}</span>
      <b className="text-[13px] leading-none">{n}</b>
    </span>
  );
}

function SquadDetails({ groups, serverNow }: { groups: GroupView[]; serverNow: number }) {
  const s = hostCopy.squad;
  const { standby, helping, requests } = squadSummary(groups);
  return (
    <div className="flex max-h-[min(65vh,28rem)] flex-col gap-3 overflow-y-auto p-0.5">
      <div className="px-1">
        <p className="text-sm font-extrabold text-ink">{s.detailsTitle}</p>
        <p className="text-xs font-bold text-muted">{s.detailsHint}</p>
      </div>
      <Section title={s.assignments} count={helping.length}>
        {helping.map((h) => (
          <li
            key={h.group.groupNo}
            className="flex items-center gap-2 rounded-md bg-surface-2/70 p-1.5"
          >
            <Mark group={h.group} />
            <span className="tnum min-w-0 shrink-0 text-sm font-extrabold text-ink">
              {groupLabel(h.group)}
            </span>
            <span className="text-faint" aria-hidden="true">
              ←
            </span>
            <span className="flex min-w-0 flex-1 flex-col leading-tight">
              <PrivateName className="truncate text-sm font-bold text-ink">
                {h.helperName}
              </PrivateName>
              <span className="tnum truncate text-[11px] font-bold text-muted">
                {h.homeGroupNo !== null ? hostCopy.groups.group(h.homeGroupNo) : ''}
                {h.since !== null
                  ? `${h.homeGroupNo !== null ? commonCopy.sep : ''}${s.since(serverNow - h.since)}`
                  : ''}
              </span>
            </span>
          </li>
        ))}
      </Section>
      <Section title={s.requests} count={requests.length}>
        {requests.map((r) => (
          <li
            key={r.group.groupNo}
            className="flex items-center gap-2 rounded-md bg-surface-2/70 p-1.5"
          >
            <Mark group={r.group} />
            <span className="tnum min-w-0 flex-1 truncate text-sm font-extrabold text-ink">
              {groupLabel(r.group)}
            </span>
            <span className="tnum shrink-0 text-[11px] font-bold text-muted">
              {s.asked(serverNow - r.requestedAt)}
            </span>
            <span
              className={cn(
                'shrink-0 rounded-full px-2 py-0.5 text-[11px] font-extrabold',
                r.status === 'searching'
                  ? 'bg-unsure-soft text-unsure-ink'
                  : 'bg-surface text-muted ring-1 ring-line ring-inset',
              )}
            >
              {s.status[r.status]}
            </span>
          </li>
        ))}
      </Section>
      <Section title={s.standbyList} count={standby.length}>
        <li className="flex flex-wrap gap-1.5">
          {standby.map((m, i) => (
            <span
              key={`${m.name}-${i}`}
              className={cn(
                'inline-flex max-w-full items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ring-1 ring-inset',
                m.offered
                  ? 'bg-unsure-soft text-unsure-ink ring-unsure/40'
                  : 'bg-surface text-ink-2 ring-line',
              )}
            >
              <PrivateName className="truncate">{m.name}</PrivateName>
              <span className="tnum shrink-0 text-faint">{m.homeGroupNo}</span>
            </span>
          ))}
        </li>
      </Section>
    </div>
  );
}

function Section({
  title,
  count,
  children,
}: {
  title: string;
  count: number;
  children: ReactNode;
}) {
  return (
    <section>
      <p className="tnum flex items-center gap-1.5 px-1 text-xs font-extrabold text-muted">
        {title}
        <span className="rounded-full bg-surface-2 px-1.5 text-[11px] text-ink-2">{count}</span>
      </p>
      {count > 0 ? (
        <ul className="mt-1.5 flex flex-col gap-1.5">{children}</ul>
      ) : (
        <p className="mt-1 px-1 text-xs text-faint">{hostCopy.squad.noneYet}</p>
      )}
    </section>
  );
}

function Mark({ group }: { group: GroupView }) {
  if (group.groupType !== 'all_help') return <GroupMarkBadge groupNo={group.groupNo} size="sm" />;
  return (
    <span className="grid size-7 shrink-0 place-items-center rounded-[9px] bg-help-soft text-help-ink">
      <Glyph name="people" className="size-4.5" />
    </span>
  );
}
