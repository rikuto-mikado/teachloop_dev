import { ChevronDown } from 'lucide-react';
import { AnimatePresence, m } from 'motion/react';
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

/**
 * 先生をよぶ as a queue, in the sidebar while groups are teaching. Only the group to visit
 * next is shown (the teacher acts on one call at a time, and the card never scrolls); the
 * rest wait behind a 「+N」 pill that opens the full order. Group marks only (no names), so
 * it is safe on the projector. The card keeps its place even when empty, so nothing jumps
 * when the first call comes.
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
  return (
    <Card
      variant="glass"
      className={cn(
        '@container/calls flex min-h-0 min-w-0 flex-col p-3.5 transition-colors duration-(--duration-slow) print:hidden lg:short:p-3',
        active && 'bg-help-soft ring-2 ring-help/55',
        className,
      )}
      aria-labelledby="help-calls-title"
    >
      <div className="flex items-center gap-2.5 px-0.5">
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
        // Only the next call is shown; the rest wait behind the 「+N」 pill right under it.
        <div className="pt-4 lg:short:pt-3">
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
          {waiting.length > 0 ? (
            <div className="mt-2 flex justify-end lg:short:mt-1.5">
              <MoreCalls waiting={waiting} {...actions} />
            </div>
          ) : null}
        </div>
      ) : (
        <div className="hidden min-h-0 flex-1 flex-col items-center justify-center gap-1.5 px-3 py-4 text-center lg:flex">
          <Glyph name="bell" className="size-8 text-line-strong" />
          <p className="text-sm font-extrabold text-muted">{c.empty}</p>
          <p className="max-w-56 text-xs leading-relaxed text-faint">{c.emptySub}</p>
        </div>
      )}
    </Card>
  );
}

/** 「+N」: the calls after the next one, in a floating list (never pushes the sidebar). */
function MoreCalls({ waiting, ...actions }: CallActions & { waiting: GroupView[] }) {
  const c = hostCopy.helpCalls;
  return (
    <Popover
      label={c.moreTitle}
      width={340}
      trigger={(props) => (
        <button
          type="button"
          {...props}
          aria-label={c.moreAria(waiting.length)}
          className="tnum inline-flex h-8 items-center gap-0.5 rounded-full bg-help pr-2 pl-3 text-white shadow-soft transition-[transform,background-color] duration-(--duration-base) hover:bg-help/90 active:scale-95 dark:text-canvas lg:short:h-7"
        >
          <span className="text-lg leading-none font-black">+{waiting.length}</span>
          <ChevronDown className="size-4 opacity-80" aria-hidden="true" />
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
              {waiting.map((group, i) => (
                <m.li
                  key={group.groupNo}
                  layout
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                >
                  <CallRow
                    group={group}
                    place={i + 2}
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
        variant="ok"
        silent
        loading={busyGroup === group.groupNo}
        disabled={offline}
        aria-label={c.resolveAria(label)}
        onClick={() => onResolve(group.groupNo)}
        icon={<Glyph name="check" className="size-4" />}
      >
        {/* Very narrow phones (320px): the button keeps its check and its name for screen
            readers, so the group label never gets squeezed out. */}
        <span className={cn(hero && '@max-[19rem]/calls:sr-only')}>{c.resolve}</span>
      </Button>
    </div>
  );
}
