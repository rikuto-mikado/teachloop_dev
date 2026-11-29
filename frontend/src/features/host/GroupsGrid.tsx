import { ChevronDown, MessageCircle } from 'lucide-react';
import { Glyph, MoodFace } from '@/components/icons/Glyph';
import { useId, type ReactNode } from 'react';
import { GroupMarkBadge } from '@/components/group/GroupMarkBadge';
import { Card, SectionTitle } from '@/components/ui/Card';
import { SwitchButton } from '@/components/ui/Switch';
import { CompactSelect } from '@/components/ui/CompactSelect';
import { Popover } from '@/components/ui/Popover';
import type { GlyphName } from '@/components/icons/glyphs';
import { cn } from '@/lib/cn';
import type { GroupMemberView, Role, TeacherView } from '@/types/protocol';
import { hostCopy } from './copy';
import { groupCardId, openCalls, recheckProgress } from './logic';
import { PrivateName } from './privacy';

const ROLE_BADGE: Record<Role, string> = {
  teach: 'bg-ok-soft text-ok-ink',
  learn: 'bg-help-soft text-help-ink',
  share: 'bg-unsure-soft text-unsure-ink',
};

export function GroupsGrid({
  view,
  onOpenChat,
  onToggleChat,
  chatBusy,
  offline,
  className,
  onGroupSize,
  groupSizeBusy,
  onToggleAvoidRepeat,
  avoidRepeatBusy,
  serverNow,
}: {
  onToggleAvoidRepeat: (enabled: boolean) => void;
  avoidRepeatBusy: boolean;
  serverNow: number;
  className?: string;
  onGroupSize: (size: number | null) => void;
  groupSizeBusy: boolean;
  view: TeacherView;
  onOpenChat: (groupNo: number) => void;
  onToggleChat: (enabled: boolean) => void;
  chatBusy: boolean;
  offline: boolean;
}) {
  const g = hostCopy.groups;
  const recheck = view.recheckEnabled ? recheckProgress(view.groups) : null;
  // 先生をよぶ: place in the queue, oldest call first.
  const callOrder = new Map(openCalls(view.groups).map((group, i) => [group.groupNo, i + 1]));
  return (
    <Card variant="glass" className={cn('flex min-w-0 flex-col p-4 sm:p-5', className)}>
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-2">
        <SectionTitle className="mr-auto">
          <Glyph name="pair" className="size-6 text-ok" />
          {g.title}
        </SectionTitle>
        {/* Phones: title + settings on the first line, the progress chips on the next. */}
        <span className="order-2 basis-full sm:hidden" aria-hidden="true" />
        <span
          className="tnum order-3 inline-flex items-center gap-1.5 rounded-full bg-ok-soft py-1.5 pr-3 pl-2.5 text-sm font-extrabold whitespace-nowrap text-ok-ink sm:order-none"
          aria-live="polite"
        >
          <Glyph name="check" className="size-4" />
          {g.progress(view.doneGroups, view.groups.length)}
        </span>
        {recheck && recheck.asked > 0 ? (
          <span
            className="tnum order-3 inline-flex animate-pop-in items-center gap-1.5 rounded-full bg-brand-soft py-1.5 pr-3 pl-2.5 text-sm font-extrabold whitespace-nowrap text-brand-ink sm:order-none"
            aria-label={hostCopy.recheck.progressAria(recheck.answered, recheck.asked)}
          >
            <Glyph name="recheck" className="size-4" />
            {hostCopy.recheck.progress(recheck.answered, recheck.asked)}
          </span>
        ) : null}
        <GroupOptions
          className="order-1 sm:order-none"
          view={view}
          offline={offline}
          onGroupSize={onGroupSize}
          groupSizeBusy={groupSizeBusy}
          onToggleAvoidRepeat={onToggleAvoidRepeat}
          avoidRepeatBusy={avoidRepeatBusy}
          onToggleChat={onToggleChat}
          chatBusy={chatBusy}
        />
      </div>
      {/* The cards: a frame that fills the screen on wide layouts and scrolls inside. */}
      <div className="-mx-1 mt-3 min-h-0 px-1 pt-1 pb-2 lg:flex-1 lg:overflow-y-auto lg:overscroll-contain">
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(14rem,100%),1fr))] items-start gap-3">
          {view.groups.map((group) => (
            <li
              key={group.groupNo}
              id={groupCardId(group.groupNo)}
              tabIndex={-1}
              className={cn(
                'flex animate-fade-up scroll-mt-24 flex-col rounded-lg p-3.5 ring-2 transition-colors duration-(--duration-slow) ring-inset focus:outline-none',
                group.done
                  ? 'bg-ok-soft ring-ok'
                  : group.helpCalledAt !== null
                    ? // Called: the border breathes orange (outline colour only), the card
                      // keeps its size, so nothing else in the grid moves.
                      'animate-call-glow bg-help-soft/60 ring-transparent outline-[3px] outline-offset-[-3px] outline-help outline-solid'
                    : 'bg-surface shadow-soft ring-line',
              )}
            >
              <h3
                className={cn(
                  'mb-2 flex items-center justify-between gap-2 font-extrabold',
                  group.done ? 'text-ok-ink' : 'text-unsure-ink',
                )}
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  {group.groupType !== 'all_help' ? (
                    <GroupMarkBadge groupNo={group.groupNo} size="md" />
                  ) : null}
                  <span
                    className={cn(
                      'whitespace-nowrap',
                      group.groupType !== 'all_help' && 'tnum text-lg',
                    )}
                  >
                    {group.groupType === 'all_help' ? g.allHelp : g.group(group.groupNo)}
                  </span>
                </span>
                {group.done ? (
                  <span className="inline-flex animate-pop-in items-center gap-1 rounded-full bg-ok py-0.5 pr-2.5 pl-1.5 text-xs text-white dark:text-canvas">
                    <Glyph name="check" className="size-3.5" />
                    {g.done}
                  </span>
                ) : group.helpCalledAt !== null ? (
                  // Same slot as 完了: the place in the teacher's queue, no extra height.
                  <span
                    className="tnum inline-flex shrink-0 animate-pop-in items-center gap-1 rounded-full bg-help py-0.5 pr-2.5 pl-1.5 text-xs whitespace-nowrap text-white dark:text-canvas"
                    title={hostCopy.helpCalls.waited(serverNow - group.helpCalledAt)}
                  >
                    <Glyph name="bell" className="size-3.5 origin-[50%_20%] animate-bell-ring" />
                    {hostCopy.helpCalls.order(callOrder.get(group.groupNo) ?? 1)}
                  </span>
                ) : null}
              </h3>
              <ul className="flex flex-col gap-1.5">
                {group.members.map((member, i) => (
                  <li
                    key={`${member.name}-${i}`}
                    className="flex items-center justify-between gap-2 rounded-sm bg-surface-2 px-3 py-1.5 text-[15px] font-bold"
                  >
                    <PrivateName className="min-w-0 flex-1 truncate">{member.name}</PrivateName>
                    <span
                      className={cn(
                        'shrink-0 rounded-full px-2.5 py-0.5 text-xs font-extrabold',
                        ROLE_BADGE[member.role],
                      )}
                    >
                      {g.roles[member.role]}
                    </span>
                    {view.recheckEnabled && group.done ? <RecheckMark member={member} /> : null}
                  </li>
                ))}
              </ul>
              {(view.chatEnabled || group.messageCount > 0) && group.members.length > 1 ? (
                <button
                  type="button"
                  onClick={() => onOpenChat(group.groupNo)}
                  className={cn(
                    'tnum mt-2.5 inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-sm text-sm font-bold transition-colors',
                    group.messageCount > 0
                      ? 'bg-brand-soft text-brand-ink hover:bg-brand-soft/70'
                      : 'text-muted hover:bg-surface-3',
                  )}
                >
                  <MessageCircle className="size-4" aria-hidden="true" />
                  {hostCopy.chat.openGroup(group.messageCount)}
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      </div>
    </Card>
  );
}

/** The member's もう一回チェック answer (same faces as the first answer), or "not yet". */
function RecheckMark({ member }: { member: GroupMemberView }) {
  const r = hostCopy.recheck;
  if (member.recheck === null) {
    return (
      <span
        role="img"
        aria-label={r.member(r.pending)}
        title={r.member(r.pending)}
        className="grid size-6 shrink-0 place-items-center rounded-full border-2 border-dashed border-line-strong"
      >
        <span className="size-1.5 rounded-full bg-faint" />
      </span>
    );
  }
  const label = r.member(r.labels[member.recheck]);
  return (
    <span role="img" aria-label={label} title={label} className="shrink-0 animate-pop-in">
      <MoodFace mood={member.recheck} className="size-6" />
    </span>
  );
}

/** Matching options while groups are formed, in a floating panel (the header stays one line). */
function GroupOptions({
  className,
  view,
  offline,
  onGroupSize,
  groupSizeBusy,
  onToggleAvoidRepeat,
  avoidRepeatBusy,
  onToggleChat,
  chatBusy,
}: {
  className?: string;
  view: TeacherView;
  offline: boolean;
  onGroupSize: (size: number | null) => void;
  groupSizeBusy: boolean;
  onToggleAvoidRepeat: (enabled: boolean) => void;
  avoidRepeatBusy: boolean;
  onToggleChat: (enabled: boolean) => void;
  chatBusy: boolean;
}) {
  const o = hostCopy.groupOptions;
  const ids = { size: useId(), avoid: useId(), chat: useId() };
  return (
    <Popover
      label={o.title}
      width={340}
      trigger={(props) => (
        <button
          type="button"
          {...props}
          className={cn(
            'inline-flex h-9 items-center gap-1.5 rounded-sm bg-surface pr-2 pl-2.5 text-sm font-extrabold text-ink-2 shadow-soft ring-1 ring-line-strong transition-colors ring-inset hover:bg-surface-2 hover:text-ink',
            className,
          )}
        >
          <Glyph name="people" className="size-4.5 text-unsure" />
          <span className="max-sm:sr-only">{o.title}</span>
          <span className="hidden font-bold text-muted 2xl:inline">
            {o.summary(hostCopy.groupSize.short(view.groupSize), view.chatEnabled)}
          </span>
          <ChevronDown className="size-4 text-faint" aria-hidden="true" />
        </button>
      )}
    >
      <p className="px-1 text-sm font-extrabold text-ink">{o.title}</p>
      <div className="mt-1 divide-y divide-line">
        <OptionRow
          icon="people"
          labelId={ids.size}
          title={hostCopy.groupSize.label}
          note={o.sizeNote}
        >
          <CompactSelect
            large
            label={hostCopy.groupSize.label}
            value={view.groupSize === null ? '' : String(view.groupSize)}
            disabled={offline || groupSizeBusy}
            onChange={(v) => onGroupSize(v === '' ? null : Number(v))}
            options={hostCopy.groupSize.options.map((x) => ({
              value: x.value === null ? '' : String(x.value),
              label: x.label,
            }))}
          />
        </OptionRow>
        <OptionRow
          icon="freshPair"
          labelId={ids.avoid}
          title={hostCopy.avoidRepeat.label}
          note={o.avoidNote}
        >
          <SwitchButton
            checked={view.avoidRepeat}
            onChange={onToggleAvoidRepeat}
            labelledBy={ids.avoid}
            loading={avoidRepeatBusy}
            disabled={offline}
          />
        </OptionRow>
        <OptionRow icon="chat" labelId={ids.chat} title={hostCopy.chat.label} note={o.chatNote}>
          <SwitchButton
            checked={view.chatEnabled}
            onChange={onToggleChat}
            labelledBy={ids.chat}
            loading={chatBusy}
            disabled={offline}
          />
        </OptionRow>
      </div>
    </Popover>
  );
}

function OptionRow({
  icon,
  labelId,
  title,
  note,
  children,
}: {
  icon: GlyphName;
  labelId: string;
  title: string;
  note: string;
  children: ReactNode;
}) {
  return (
    <div className="flex items-center gap-3 px-1 py-2.5">
      <Glyph name={icon} className="size-5 shrink-0 text-muted" />
      <span className="min-w-0 flex-1 leading-tight">
        <span id={labelId} className="block text-sm font-extrabold text-ink">
          {title}
        </span>
        <span className="block text-xs font-bold text-muted">{note}</span>
      </span>
      <span className="shrink-0">{children}</span>
    </div>
  );
}
