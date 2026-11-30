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
import type { GroupMemberView, GroupView, Role, TeacherView } from '@/types/protocol';
import { commonCopy } from '@/lib/commonCopy';
import { hostCopy } from './copy';
import { groupCardId, openCalls, recheckProgress } from './logic';
import { PrivateName } from './privacy';

const ROLE_BADGE: Record<Role, string> = {
  teach: 'bg-ok-soft text-ok-ink',
  learn: 'bg-help-soft text-help-ink',
  share: 'bg-unsure-soft text-unsure-ink',
};

/** From this many members a card spans two columns (members in two columns). */
const BIG_GROUP = 5;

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
  const isBig = (group: GroupView) => group.members.length >= BIG_GROUP;
  const showChat = (group: GroupView) =>
    (view.chatEnabled || group.messageCount > 0) && group.members.length > 1;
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
      <div className="@container -mx-1 mt-3 min-h-0 px-1 pt-1 pb-2 lg:flex-1 lg:overflow-y-auto lg:overscroll-contain">
        {/* Side by side, cards in one row share its height (members on top, chat on the
            bottom edge), so a row never looks ragged; each row is as tall as it needs, so one
            big group doesn't stretch the whole grid. Big groups (5+) take two columns and list
            members in two columns, so a 6-person group is as tall as a trio; the class-wide
            group takes the whole row. One column (phones) keeps natural heights. */}
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(14rem,100%),1fr))] items-start gap-3 @min-[29.5rem]:items-stretch">
          {view.groups.map((group) => (
            <li
              key={group.groupNo}
              id={groupCardId(group.groupNo)}
              tabIndex={-1}
              className={cn(
                group.groupType === 'all_help'
                  ? 'col-span-full'
                  : isBig(group) && '@min-[29.5rem]:col-span-2',
                '@container/card flex animate-fade-up scroll-mt-24 flex-col rounded-lg p-3.5 ring-2 transition-colors duration-(--duration-slow) ring-inset focus:outline-none',
                group.done
                  ? 'bg-ok-soft ring-ok'
                  : group.helpCalledAt !== null
                    ? // Called: the border breathes orange (outline colour only), the card
                      // keeps its size, so nothing else in the grid moves.
                      'animate-call-glow bg-help-soft/60 ring-transparent outline-[3px] outline-offset-[-3px] outline-help outline-solid'
                    : 'bg-surface shadow-soft ring-line',
              )}
            >
              {/* One line at every width: the mark and number never shrink; on a narrow card
                  (< 17rem, e.g. four columns on a laptop) the badges drop their words and keep
                  the icon + number, so two-digit groups and queue places never collide. */}
              <h3
                className={cn(
                  'mb-2 flex items-center gap-2 font-extrabold',
                  group.done ? 'text-ok-ink' : 'text-unsure-ink',
                )}
              >
                <span className="flex min-w-0 flex-1 items-center gap-2.5 @max-[15rem]/card:gap-2">
                  {group.groupType !== 'all_help' ? (
                    <GroupMarkBadge groupNo={group.groupNo} size="md" />
                  ) : null}
                  <span
                    className={cn(
                      'min-w-0 truncate',
                      group.groupType !== 'all_help' && 'tnum text-lg @max-[15rem]/card:text-base',
                    )}
                  >
                    {group.groupType === 'all_help' ? g.allHelp : g.group(group.groupNo)}
                  </span>
                </span>
                {group.done ? (
                  <span className="inline-flex shrink-0 animate-pop-in items-center gap-1 rounded-full bg-ok py-0.5 pr-2.5 pl-1.5 text-xs whitespace-nowrap text-white @max-[17rem]/card:px-1 dark:text-canvas">
                    <Glyph name="check" className="size-3.5" />
                    <span className="@max-[17rem]/card:sr-only">{g.done}</span>
                  </span>
                ) : group.helpCalledAt !== null ? (
                  // Same slot as 完了: the place in the teacher's queue, no extra height.
                  <span
                    className="tnum inline-flex shrink-0 animate-pop-in items-center gap-1 rounded-full bg-help py-0.5 pr-2.5 pl-1.5 text-xs whitespace-nowrap text-white @max-[17rem]/card:pr-2 dark:text-canvas"
                    title={`${hostCopy.helpCalls.order(callOrder.get(group.groupNo) ?? 1)}${commonCopy.sep}${hostCopy.helpCalls.waited(serverNow - group.helpCalledAt)}`}
                  >
                    <Glyph name="bell" className="size-3.5 origin-[50%_20%] animate-bell-ring" />
                    <span className="hidden @min-[17rem]/card:inline">
                      {hostCopy.helpCalls.order(callOrder.get(group.groupNo) ?? 1)}
                    </span>
                    <span className="@min-[17rem]/card:hidden" aria-hidden="true">
                      {callOrder.get(group.groupNo) ?? 1}
                    </span>
                    <span className="sr-only @min-[17rem]/card:hidden">
                      {hostCopy.helpCalls.order(callOrder.get(group.groupNo) ?? 1)}
                    </span>
                  </span>
                ) : null}
              </h3>
              <ul
                className={cn(
                  'flex flex-col gap-1.5',
                  (isBig(group) || group.groupType === 'all_help') &&
                    '@min-[29.5rem]:grid @min-[29.5rem]:grid-cols-2 @min-[29.5rem]:gap-x-2',
                  group.groupType === 'all_help' && '@min-[44rem]:grid-cols-3',
                  showChat(group) && 'mb-2.5',
                )}
              >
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
              {showChat(group) ? (
                <button
                  type="button"
                  onClick={() => onOpenChat(group.groupNo)}
                  className={cn(
                    // mt-auto: the chat row sits on the card's bottom edge in a stretched row.
                    'tnum mt-auto inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-sm text-sm font-bold transition-colors',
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
