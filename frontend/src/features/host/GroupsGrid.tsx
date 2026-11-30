import { ChevronDown, MessageCircle } from 'lucide-react';
import { Glyph, MoodFace } from '@/components/icons/Glyph';
import { useId, useState, type ReactNode } from 'react';
import { PHONE_QUERY, useMediaQuery } from '@/lib/useMediaQuery';
import { GroupMarkBadge } from '@/components/group/GroupMarkBadge';
import { Card, SectionTitle } from '@/components/ui/Card';
import { SwitchButton } from '@/components/ui/Switch';
import { CompactSelect } from '@/components/ui/CompactSelect';
import { Popover } from '@/components/ui/Popover';
import type { GlyphName } from '@/components/icons/glyphs';
import { cn } from '@/lib/cn';
import type { GroupMemberView, GroupView, TeacherView } from '@/types/protocol';
import { commonCopy } from '@/lib/commonCopy';
import { hostCopy } from './copy';
import { groupCardId, groupLabel, openCalls } from './logic';
import { PrivateName } from './privacy';

/** From this many members a card spans two columns (members in two columns). */
const BIG_GROUP = 5;

/**
 * The groups while they teach. Calm by default — white cards, ink text, roles as quiet
 * words — so colour keeps one meaning each: orange = this group needs you (a call), green =
 * done (and the card sinks back), the group mark = how students find each other.
 *
 * Wide: cards in a grid (its own scrolling frame). Phones: one line per group (mark, number,
 * names, state), tap to open its members, so a whole class fits in a short scroll.
 */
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
  const phone = useMediaQuery(PHONE_QUERY);
  const callOrder = new Map(openCalls(view.groups).map((group, i) => [group.groupNo, i + 1]));
  const people = view.groups.reduce((sum, group) => sum + group.members.length, 0);
  const cardProps = (group: GroupView): CardProps => ({
    group,
    place: callOrder.get(group.groupNo) ?? null,
    serverNow,
    recheck: view.recheckEnabled,
    chat: (view.chatEnabled || group.messageCount > 0) && group.members.length > 1,
    onOpenChat,
  });
  return (
    <Card variant="glass" className={cn('flex min-w-0 flex-col p-4 sm:p-5', className)}>
      <div className="flex items-center gap-2.5">
        <SectionTitle className="min-w-0">
          <Glyph name="pair" className="size-6 text-muted" />
          <span className="truncate">{g.title}</span>
        </SectionTitle>
        <span className="tnum mr-auto hidden truncate text-sm font-bold text-muted min-[420px]:inline">
          {g.count(view.groups.length, people)}
        </span>
        <GroupOptions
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
      {phone ? (
        <ul className="mt-3 flex flex-col gap-1.5">
          {view.groups.map((group) => (
            <GroupRow key={group.groupNo} {...cardProps(group)} />
          ))}
        </ul>
      ) : (
        // The cards: a frame that fills the screen on wide layouts and scrolls inside.
        <div className="@container -mx-1 mt-3 min-h-0 px-1 pt-1 pb-2 lg:flex-1 lg:overflow-y-auto lg:overscroll-contain">
          {/* Side by side, cards in one row share its height (members on top), so a row never
              looks ragged; each row is as tall as it needs. Big groups (5+) take two columns
              and list members in two columns, so a 6-person group is as tall as a trio; the
              class-wide group takes the whole row. */}
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(13.5rem,100%),1fr))] items-start gap-2.5 @min-[29.5rem]:items-stretch">
            {view.groups.map((group) => (
              <GroupCard key={group.groupNo} {...cardProps(group)} />
            ))}
          </ul>
        </div>
      )}
    </Card>
  );
}

interface CardProps {
  group: GroupView;
  /** Place in the 先生をよぶ queue (1 = next), or null when not calling. */
  place: number | null;
  serverNow: number;
  recheck: boolean;
  chat: boolean;
  onOpenChat: (groupNo: number) => void;
}

/** Shared by card and row: the state's frame (calling breathes orange; done sinks back). */
function frame(group: GroupView): string {
  return group.done
    ? 'bg-surface-2/70 ring-1 ring-line'
    : group.helpCalledAt !== null
      ? // Called: the border breathes orange (outline colour only), so nothing else moves.
        'animate-call-glow bg-help-soft/50 outline-[3px] outline-offset-[-3px] outline-help outline-solid'
      : 'bg-surface shadow-soft ring-1 ring-line';
}

function GroupCard({ group, place, serverNow, recheck, chat, onOpenChat }: CardProps) {
  const g = hostCopy.groups;
  const big = group.members.length >= BIG_GROUP;
  const label = groupLabel(group);
  return (
    <li
      id={groupCardId(group.groupNo)}
      tabIndex={-1}
      className={cn(
        group.groupType === 'all_help' ? 'col-span-full' : big && '@min-[29.5rem]:col-span-2',
        '@container/card flex animate-fade-up scroll-mt-24 flex-col rounded-lg p-3 transition-[background-color,box-shadow] duration-(--duration-slow) ring-inset focus:outline-none',
        frame(group),
      )}
    >
      {/* One line at every width: the mark and number never shrink; on a narrow card
          (< 17rem, e.g. four columns on a laptop) the badges keep only icon + number. */}
      <h3 className="mb-1.5 flex h-9 items-center gap-2 font-extrabold">
        <span className="flex min-w-0 flex-1 items-center gap-2.5 @max-[15rem]/card:gap-2">
          {group.groupType !== 'all_help' ? (
            <GroupMarkBadge
              groupNo={group.groupNo}
              size="md"
              className={cn('size-9 text-lg transition-opacity', group.done && 'opacity-60')}
            />
          ) : null}
          {group.groupType === 'all_help' ? (
            <span className={cn('min-w-0 truncate', group.done ? 'text-muted' : 'text-ink')}>
              {label}
            </span>
          ) : (
            <span className={cn('tnum min-w-0', group.done ? 'text-muted' : 'text-ink')}>
              {/* Roomy cards: 「グループ 7」 on one line. Narrow cards (four columns on a
                  laptop, with chat and a call badge beside it): the word sits small above
                  the number, so the number is never cut off. */}
              <span className="block truncate text-lg @max-[17rem]/card:hidden">{label}</span>
              <span className="hidden leading-none @max-[17rem]/card:block" aria-hidden="true">
                <span className="block text-[11px] font-bold whitespace-nowrap text-muted">
                  {g.groupWord}
                </span>
                <span className="block text-lg">{group.groupNo}</span>
              </span>
              <span className="hidden @max-[17rem]/card:sr-only @max-[17rem]/card:block">
                {label}
              </span>
            </span>
          )}
        </span>
        {chat ? <ChatButton group={group} label={label} onOpenChat={onOpenChat} /> : null}
        <StateBadge group={group} place={place} serverNow={serverNow} />
      </h3>
      <ul
        className={cn(
          'flex flex-col',
          (big || group.groupType === 'all_help') &&
            '@min-[29.5rem]:grid @min-[29.5rem]:grid-cols-2 @min-[29.5rem]:gap-x-4',
          group.groupType === 'all_help' && '@min-[44rem]:grid-cols-3',
        )}
      >
        {group.members.map((member, i) => (
          <MemberLine
            key={`${member.name}-${i}`}
            member={member}
            done={group.done}
            recheck={recheck && group.done}
          />
        ))}
      </ul>
    </li>
  );
}

/** Phones: one line per group; tap to see its members (roles, もう一回チェック, chat). */
function GroupRow({ group, place, serverNow, recheck, chat, onOpenChat }: CardProps) {
  const g = hostCopy.groups;
  const [open, setOpen] = useState(false);
  const label = groupLabel(group);
  const panelId = useId();
  return (
    <li
      id={groupCardId(group.groupNo)}
      tabIndex={-1}
      className={cn(
        'animate-fade-up scroll-mt-40 rounded-lg transition-[background-color,box-shadow] duration-(--duration-slow) ring-inset focus:outline-none',
        frame(group),
      )}
    >
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={g.details(label)}
        className="flex min-h-14 w-full min-w-0 items-center gap-3 rounded-lg py-2 pr-2.5 pl-2.5 text-left"
      >
        {group.groupType !== 'all_help' ? (
          <GroupMarkBadge
            groupNo={group.groupNo}
            size="sm"
            className={cn(group.done && 'opacity-60')}
          />
        ) : (
          <span className="grid size-7 shrink-0 place-items-center rounded-[9px] bg-help-soft text-help-ink">
            <Glyph name="people" className="size-4.5" />
          </span>
        )}
        <span className="flex min-w-0 flex-1 flex-col leading-tight">
          <span
            className={cn(
              'tnum truncate text-[15px] font-extrabold',
              group.done ? 'text-muted' : 'text-ink',
            )}
          >
            {label}
          </span>
          <span className="mt-0.5 truncate text-[13px] font-bold text-muted">
            {group.members.map((m, i) => (
              <span key={`${m.name}-${i}`}>
                {i > 0 ? commonCopy.sep : null}
                <PrivateName>{m.name}</PrivateName>
              </span>
            ))}
          </span>
        </span>
        {/* The chat opens from the details; here only how lively it is. */}
        {/* Hidden while calling (the call matters more) and on 320px phones. */}
        {chat && group.messageCount > 0 && place === null ? (
          <span className="tnum inline-flex shrink-0 items-center gap-0.5 text-xs font-extrabold text-muted max-[359px]:hidden">
            <MessageCircle className="size-3.5" aria-hidden="true" />
            {group.messageCount}
          </span>
        ) : null}
        <StateBadge group={group} place={place} serverNow={serverNow} compact />
        <ChevronDown
          className={cn(
            'size-4 shrink-0 text-faint transition-transform duration-(--duration-base)',
            open && 'rotate-180',
          )}
          aria-hidden="true"
        />
      </button>
      {open ? (
        <ul id={panelId} className="animate-fade-up px-3 pb-2.5">
          {group.members.map((member, i) => (
            <MemberLine
              key={`${member.name}-${i}`}
              member={member}
              done={group.done}
              recheck={recheck && group.done}
            />
          ))}
          {chat ? (
            <li className="pt-1.5">
              <button
                type="button"
                onClick={() => onOpenChat(group.groupNo)}
                className="tnum inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-md bg-surface-2 text-sm font-bold text-ink-2 ring-1 ring-line transition-colors ring-inset active:bg-surface-3"
              >
                <MessageCircle className="size-4" aria-hidden="true" />
                {hostCopy.chat.openGroup(group.messageCount)}
              </button>
            </li>
          ) : null}
        </ul>
      ) : null}
    </li>
  );
}

/** A member: name, then the role as a quiet word (and the もう一回チェック face when done). */
function MemberLine({
  member,
  done,
  recheck,
}: {
  member: GroupMemberView;
  done: boolean;
  recheck: boolean;
}) {
  const g = hostCopy.groups;
  return (
    <li className="flex min-h-8 items-center gap-2 border-t border-line/60 px-0.5 py-1 first:border-t-0">
      <PrivateName
        className={cn(
          'min-w-0 flex-1 truncate text-[15px] font-bold',
          done ? 'text-ink-2' : 'text-ink',
        )}
      >
        {member.name}
      </PrivateName>
      <span
        className={cn(
          'shrink-0 text-xs font-bold',
          member.role === 'teach' ? 'text-ink-2' : 'text-muted',
        )}
      >
        {g.roles[member.role]}
      </span>
      {recheck ? <RecheckMark member={member} /> : null}
    </li>
  );
}

/** The group chat, as a small icon with its message count (opens the chat monitor). */
function ChatButton({
  group,
  label,
  onOpenChat,
}: {
  group: GroupView;
  label: string;
  onOpenChat: (groupNo: number) => void;
}) {
  const n = group.messageCount;
  return (
    <button
      type="button"
      onClick={() => onOpenChat(group.groupNo)}
      aria-label={hostCopy.groups.chatAria(label, n)}
      title={hostCopy.groups.chatAria(label, n)}
      className={cn(
        // Narrowest cards (five columns on a projector): the icon alone, the count stays in
        // its name, so the group number keeps its room.
        'tnum inline-flex h-8 min-w-8 shrink-0 items-center justify-center gap-1 rounded-full px-2 text-xs font-extrabold transition-colors @max-[13rem]/card:px-0',
        n > 0
          ? 'bg-surface-2 text-ink-2 ring-1 ring-line ring-inset hover:bg-surface-3 hover:text-ink'
          : 'text-faint hover:bg-surface-2 hover:text-muted',
      )}
    >
      <MessageCircle className="size-4" aria-hidden="true" />
      {n > 0 ? (
        <span className="@max-[13rem]/card:hidden" aria-hidden="true">
          {n}
        </span>
      ) : null}
    </button>
  );
}

/** 完了 or the place in the call queue, in one slot (never adds height). */
function StateBadge({
  group,
  place,
  serverNow,
  compact = false,
}: {
  group: GroupView;
  place: number | null;
  serverNow: number;
  /** Phones: icon + number only. */
  compact?: boolean;
}) {
  const g = hostCopy.groups;
  const h = hostCopy.helpCalls;
  if (group.done) {
    return (
      <span
        className={cn(
          'inline-flex h-7 shrink-0 animate-pop-in items-center gap-1 rounded-full bg-ok-soft pr-2.5 pl-1.5 text-xs font-extrabold whitespace-nowrap text-ok-ink',
          compact
            ? 'w-7 justify-center px-0'
            : '@max-[17rem]/card:w-7 @max-[17rem]/card:justify-center @max-[17rem]/card:px-0',
        )}
        title={g.done}
      >
        <Glyph name="check" className="size-4" />
        <span className={cn(compact ? 'sr-only' : '@max-[17rem]/card:sr-only')}>{g.done}</span>
      </span>
    );
  }
  if (group.helpCalledAt === null || place === null) return null;
  const order = h.order(place);
  return (
    <span
      className="tnum inline-flex h-7 shrink-0 animate-pop-in items-center gap-1 rounded-full bg-help pr-2.5 pl-1.5 text-xs font-extrabold whitespace-nowrap text-white dark:text-canvas"
      title={`${order}${commonCopy.sep}${h.waited(serverNow - group.helpCalledAt)}`}
    >
      <Glyph name="bell" className="size-4 origin-[50%_20%] animate-bell-ring" />
      <span className={cn(compact ? 'hidden' : 'hidden @min-[17rem]/card:inline')}>{order}</span>
      <span className={cn(!compact && '@min-[17rem]/card:hidden')} aria-hidden="true">
        {place}
      </span>
      <span className={cn('sr-only', !compact && '@min-[17rem]/card:hidden')}>{order}</span>
    </span>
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
  view,
  offline,
  onGroupSize,
  groupSizeBusy,
  onToggleAvoidRepeat,
  avoidRepeatBusy,
  onToggleChat,
  chatBusy,
}: {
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
            'ml-auto inline-flex h-9 shrink-0 items-center gap-1.5 rounded-sm bg-surface pr-2 pl-2.5 text-sm font-extrabold text-ink-2 shadow-soft ring-1 ring-line-strong transition-colors ring-inset hover:bg-surface-2 hover:text-ink',
          )}
        >
          <Glyph name="people" className="size-4.5 text-muted" />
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
