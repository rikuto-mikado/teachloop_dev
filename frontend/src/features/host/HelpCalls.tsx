import { ChevronDown } from 'lucide-react';
import { AnimatePresence, m } from 'motion/react';
import { useLayoutEffect, useState } from 'react';
import { GroupMarkBadge } from '@/components/group/GroupMarkBadge';
import { Glyph } from '@/components/icons/Glyph';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Popover } from '@/components/ui/Popover';
import { cn } from '@/lib/cn';
import { commonCopy } from '@/lib/commonCopy';
import type { GroupView } from '@/types/protocol';
import { hostCopy } from './copy';
import { groupLabel } from './logic';

type CallActions = {
  serverNow: number;
  /** The group whose call is being resolved right now. */
  busyGroup: number | null;
  offline: boolean;
  onResolve: (groupNo: number) => void;
  onJump: (groupNo: number) => void;
};

/** Height of a waiting row (matches `CallRow`: 6 + 4 + 36 + 4 + 6 px) and the gap. */
const ROW = 56;
const GAP = 8;

/**
 * 先生をよぶ as a queue, while groups are teaching. The next group is the hero (つぎはここ);
 * the ones after it are listed as rows in calling order, each with its place, how long it
 * has waited and 対応した. Nothing is hidden that fits, and nothing ever moves the page:
 *
 * The card's height comes from its parent (wide: the sidebar's free height; phones: one
 * fixed height under the class bar), never from the queue. The rows fill what is left under
 * the hero (measured); only when the queue is longer does the last slot turn into
 * 「ほかに N グループ」, which opens the rest in a floating list. It never scrolls, never
 * grows, and is there even when empty, so the first call doesn't push anything.
 *
 * Group marks only (no names), so it is safe on the projector. The card keeps its place even
 * when empty, so nothing jumps when the first call comes.
 */
export function HelpCalls({
  calls,
  className,
  ...actions
}: CallActions & {
  calls: GroupView[];
  className?: string;
}) {
  const c = hostCopy.helpCalls;
  const active = calls.length > 0;
  const [next, ...waiting] = calls;
  const [listRef, slots] = useRowCapacity();
  const fits = waiting.length <= slots;
  const shown = fits ? waiting : waiting.slice(0, Math.max(0, slots - 1));
  const hidden = fits ? [] : waiting.slice(shown.length);
  return (
    <Card
      variant="glass"
      className={cn(
        '@container/calls flex min-h-0 min-w-0 flex-col p-3.5 transition-colors duration-(--duration-slow) print:hidden lg:short:p-3',
        // Active: an orange edge only. The hero row carries the colour, so a tall sidebar
        // card never turns into a big orange block.
        active && 'ring-2 ring-help/45',
        className,
      )}
      aria-labelledby="help-calls-title"
    >
      <div className="flex shrink-0 items-center gap-2.5 px-0.5">
        <span
          className={cn(
            'grid size-9 shrink-0 place-items-center rounded-full',
            active ? 'bg-help text-white dark:text-canvas' : 'bg-surface-2 text-muted',
          )}
        >
          <Glyph
            name="bell"
            className={cn('size-5 origin-[50%_20%]', active && 'animate-bell-ring')}
          />
        </span>
        <span className="min-w-0 flex-1 leading-tight">
          <span
            id="help-calls-title"
            className={cn('block font-extrabold', active ? 'text-help-ink' : 'text-ink')}
          >
            {c.queueTitle}
          </span>
          <span
            className={cn(
              'block text-xs font-bold',
              active ? 'text-help-ink/80 lg:short:hidden' : 'text-muted',
            )}
          >
            {active ? c.orderHint : c.idleHint}
          </span>
        </span>
        {/* How many groups are waiting, readable from across the room. */}
        <span
          className={cn(
            'tnum flex shrink-0 items-baseline gap-0.5 rounded-lg px-2.5 py-1',
            active ? 'bg-help text-white dark:text-canvas' : 'bg-surface-2 text-faint',
          )}
          aria-live="polite"
          aria-label={c.countAria(calls.length)}
        >
          <span className="text-2xl leading-none font-black">{calls.length}</span>
          <span className="text-xs font-extrabold">{c.countUnit}</span>
        </span>
      </div>

      {next ? (
        <>
          <div className="shrink-0 pt-4 lg:short:pt-3">
            <AnimatePresence mode="popLayout" initial={false}>
              <m.div
                key={next.groupNo}
                initial={{ opacity: 0, y: 10, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, x: 24, scale: 0.97 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                className="relative"
              >
                <span className="absolute -top-2.5 left-2.5 z-10 rounded-full bg-help px-2 py-px text-[11px] font-extrabold text-white shadow-soft dark:text-canvas">
                  {c.nextTag}
                </span>
                <CallRow group={next} place={1} hero {...actions} />
              </m.div>
            </AnimatePresence>
          </div>
          {waiting.length > 0 ? (
            <p className="mt-3 shrink-0 px-1 text-xs font-extrabold text-muted lg:short:mt-2">
              {c.nextUp}
            </p>
          ) : null}
          {/* This frame takes the height left under the hero; its size decides the rows. */}
          <div ref={listRef} className="mt-1.5 min-h-0 flex-1 overflow-hidden">
            {/* popLayout: a leaving row steps out of the flow at once, so two rows never
                share a slot (and get cut by the frame) while one is replaced. */}
            <ol className="relative flex flex-col gap-2">
              <AnimatePresence initial={false} mode="popLayout">
                {shown.map((group, i) => (
                  <m.li
                    key={group.groupNo}
                    layout
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <CallRow group={group} place={i + 2} {...actions} />
                  </m.li>
                ))}
                {hidden.length > 0 ? (
                  <m.li key="more" layout transition={{ duration: 0.2 }}>
                    <MoreCalls hidden={hidden} firstPlace={shown.length + 2} {...actions} />
                  </m.li>
                ) : null}
              </AnimatePresence>
            </ol>
          </div>
        </>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-1.5 px-3 py-4 text-center">
          <Glyph name="bell" className="size-8 text-line-strong" />
          <p className="text-sm font-extrabold text-muted">{c.empty}</p>
          <p className="max-w-56 text-xs leading-relaxed text-faint">{c.emptySub}</p>
        </div>
      )}
    </Card>
  );
}

/** How many waiting rows fit in the measured frame (at least one), kept up to date. */
function useRowCapacity() {
  const [node, setNode] = useState<HTMLDivElement | null>(null);
  const [capacity, setCapacity] = useState(1);
  useLayoutEffect(() => {
    if (!node) return;
    const measure = () =>
      setCapacity(Math.max(1, Math.floor((node.clientHeight + GAP) / (ROW + GAP))));
    measure();
    if (typeof ResizeObserver !== 'function') return;
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [node]);
  return [setNode, capacity] as const;
}

/**
 * The last slot when the queue is longer than the room: 「ほかに N グループ」 with their marks
 * stacked, opening the rest (jump / 対応した per group) in a floating list.
 */
function MoreCalls({
  hidden,
  firstPlace,
  ...actions
}: CallActions & { hidden: GroupView[]; firstPlace: number }) {
  const c = hostCopy.helpCalls;
  return (
    <Popover
      label={c.moreTitle}
      width={340}
      trigger={(props) => (
        <button
          type="button"
          {...props}
          aria-label={c.queueAria(hidden.map((g) => groupLabel(g)))}
          className="group flex h-14 w-full min-w-0 items-center gap-3 rounded-lg bg-surface-2/70 pr-3 pl-3 text-left ring-1 ring-line transition-colors duration-(--duration-base) ring-inset hover:bg-surface-2 hover:ring-line-strong aria-expanded:bg-surface-2 aria-expanded:ring-line-strong"
        >
          {/* Their marks, the earliest on top, each letter left readable. */}
          <span className="flex shrink-0 -space-x-1.5" aria-hidden="true">
            {hidden.slice(0, 3).map((group, i) => (
              <span
                key={group.groupNo}
                className="relative rounded-[10px] ring-2 ring-surface-2"
                style={{ zIndex: 3 - i }}
              >
                <PeekMark group={group} />
              </span>
            ))}
          </span>
          <span className="flex min-w-0 flex-1 flex-col leading-tight">
            <span className="tnum truncate text-[15px] font-extrabold text-ink">
              {c.moreRow(hidden.length)}
            </span>
            <span className="truncate text-xs font-bold text-muted">{c.moreRowSub}</span>
          </span>
          <ChevronDown
            className="size-4 shrink-0 text-muted transition-transform duration-(--duration-base) group-aria-expanded:rotate-180"
            aria-hidden="true"
          />
        </button>
      )}
    >
      {(close) => (
        <>
          <div className="flex items-baseline justify-between gap-2 px-1">
            <p className="text-sm font-extrabold text-ink">{c.moreTitle}</p>
            <p className="text-xs font-bold text-muted">{c.orderHint}</p>
          </div>
          <ol className="mt-2.5 flex max-h-[min(60vh,22rem)] flex-col gap-2 overflow-y-auto p-0.5">
            <AnimatePresence initial={false}>
              {hidden.map((group, i) => (
                <m.li
                  key={group.groupNo}
                  layout
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                >
                  <CallRow
                    group={group}
                    place={firstPlace + i}
                    {...actions}
                    onJump={(groupNo) => {
                      close();
                      actions.onJump(groupNo);
                    }}
                  />
                </m.li>
              ))}
            </AnimatePresence>
          </ol>
        </>
      )}
    </Popover>
  );
}

/** A group's mark (the class-wide group has none: a people tile instead). */
function PeekMark({ group }: { group: GroupView }) {
  if (group.groupType !== 'all_help') return <GroupMarkBadge groupNo={group.groupNo} size="sm" />;
  return (
    <span className="grid size-7 place-items-center rounded-[9px] bg-help-soft text-help-ink">
      <Glyph name="people" className="size-4.5" />
    </span>
  );
}

function CallRow({
  group,
  place,
  hero = false,
  serverNow,
  busyGroup,
  offline,
  onResolve,
  onJump,
}: CallActions & { group: GroupView; place: number; hero?: boolean }) {
  const c = hostCopy.helpCalls;
  const label = groupLabel(group);
  return (
    <div
      className={cn(
        'flex items-center gap-2 rounded-lg bg-surface p-1.5 pr-2 shadow-soft',
        hero ? 'ring-2 ring-help' : 'ring-1 ring-line',
      )}
    >
      <button
        type="button"
        onClick={() => onJump(group.groupNo)}
        aria-label={`${c.order(place)}${commonCopy.colon}${c.jump(label)}`}
        className={cn(
          'flex min-w-0 flex-1 items-center gap-2 rounded-md p-1 text-left transition-colors hover:bg-surface-2',
          hero && 'gap-2.5 py-1.5 lg:short:py-1',
        )}
      >
        <span
          className={cn(
            'tnum flex shrink-0 flex-col items-center justify-center rounded-md font-black',
            hero
              ? 'size-11 bg-help text-white @max-[19rem]/calls:size-9 dark:text-canvas'
              : 'size-9 bg-help-soft text-help-ink',
          )}
        >
          <span className={cn('leading-none', hero ? 'text-xl' : 'text-base')}>{place}</span>
          <span className="text-[9px] leading-none font-extrabold">
            {hostCopy.misc.orderSuffix(place)}
          </span>
        </span>
        {group.groupType !== 'all_help' ? (
          <GroupMarkBadge
            groupNo={group.groupNo}
            size={hero ? 'md' : 'sm'}
            className={cn(hero && '@max-[19rem]/calls:size-8 @max-[19rem]/calls:text-base')}
          />
        ) : null}
        <span className="flex min-w-0 flex-col leading-tight">
          <span
            className={cn(
              'tnum truncate font-extrabold text-ink',
              hero ? 'text-[17px]' : 'text-[15px]',
            )}
          >
            {label}
          </span>
          <span className="tnum text-xs font-bold text-muted">
            {c.waited(serverNow - (group.helpCalledAt ?? serverNow))}
          </span>
        </span>
      </button>
      <Button
        size="sm"
        // Green only for the call the teacher is at; later ones resolve quietly.
        variant={hero ? 'ok' : 'secondary'}
        silent
        loading={busyGroup === group.groupNo}
        disabled={offline}
        aria-label={c.resolveAria(label)}
        onClick={() => onResolve(group.groupNo)}
        icon={<Glyph name="check" className="size-4" />}
      >
        {/* Very narrow phones (320px): the button keeps its check and its name for screen
            readers, so the group label never gets squeezed out. */}
        <span className="@max-[19rem]/calls:sr-only">{c.resolve}</span>
      </Button>
    </div>
  );
}
