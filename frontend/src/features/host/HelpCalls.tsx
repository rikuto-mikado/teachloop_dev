import { AnimatePresence, m } from 'motion/react';
import { GroupMarkBadge } from '@/components/group/GroupMarkBadge';
import { Glyph } from '@/components/icons/Glyph';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { cn } from '@/lib/cn';
import type { GroupView } from '@/types/protocol';
import { hostCopy } from './copy';
import { groupLabel } from './logic';
import { commonCopy } from '@/lib/commonCopy';

/**
 * 先生をよぶ as a queue, in the sidebar while groups are teaching: oldest call first, the
 * next one marked つぎはここ. Group marks only (no names), so it is safe on the projector.
 * The card keeps its place even when empty, so nothing jumps when the first call comes.
 */
export function HelpCalls({
  calls,
  serverNow,
  busyGroup,
  offline,
  onResolve,
  onJump,
  className,
}: {
  calls: GroupView[];
  serverNow: number;
  /** The group whose call is being resolved right now. */
  busyGroup: number | null;
  offline: boolean;
  onResolve: (groupNo: number) => void;
  onJump: (groupNo: number) => void;
  className?: string;
}) {
  const c = hostCopy.helpCalls;
  const active = calls.length > 0;
  return (
    <Card
      variant="glass"
      className={cn(
        'flex min-h-0 flex-col p-3.5 transition-colors duration-(--duration-slow) print:hidden',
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
            className={cn('block text-xs font-bold', active ? 'text-help-ink/80' : 'text-muted')}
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

      {active ? (
        <ol
          // The bottom edge fades out, so a longer queue reads as "there is more below";
          // the extra bottom padding lets the last call scroll fully clear of the fade.
          className="mt-1 flex min-h-0 flex-col gap-2 overflow-y-auto [mask-image:linear-gradient(to_bottom,black_calc(100%-1.25rem),transparent)] px-0.5 pt-3 pb-5 max-lg:[mask-image:none] max-lg:pb-0.5"
        >
          <AnimatePresence initial={false}>
            {calls.map((group, i) => {
              const label = groupLabel(group);
              const first = i === 0;
              return (
                <m.li
                  key={group.groupNo}
                  layout
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  className={cn(
                    'relative flex shrink-0 items-center gap-2 rounded-lg bg-surface p-1.5 pr-2 shadow-soft',
                    first && 'ring-2 ring-help',
                  )}
                >
                  {first ? (
                    <span className="absolute -top-2.5 left-2 rounded-full bg-help px-2 py-px text-[11px] font-extrabold text-white shadow-soft dark:text-canvas">
                      {c.nextTag}
                    </span>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => onJump(group.groupNo)}
                    aria-label={`${c.order(i + 1)}${commonCopy.colon}${c.jump(label)}`}
                    className="flex min-w-0 flex-1 items-center gap-2 rounded-md p-1 text-left transition-colors hover:bg-surface-2"
                  >
                    <span
                      className={cn(
                        'tnum flex size-10 shrink-0 flex-col items-center justify-center rounded-md font-black',
                        first
                          ? 'bg-help text-white dark:text-canvas'
                          : 'bg-help-soft text-help-ink',
                      )}
                    >
                      <span className="text-lg leading-none">{i + 1}</span>
                      <span className="text-[9px] leading-none font-extrabold">
                        {hostCopy.misc.orderSuffix(i + 1)}
                      </span>
                    </span>
                    {group.groupType !== 'all_help' ? (
                      <GroupMarkBadge groupNo={group.groupNo} size="sm" />
                    ) : null}
                    <span className="flex min-w-0 flex-col leading-tight">
                      <span className="tnum truncate text-[15px] font-extrabold text-ink">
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
                    {c.resolve}
                  </Button>
                </m.li>
              );
            })}
          </AnimatePresence>
        </ol>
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
