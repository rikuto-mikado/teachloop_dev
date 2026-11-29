import { MessageCircle } from 'lucide-react';
import { Glyph } from '@/components/icons/Glyph';
import type { ReactNode } from 'react';
import { GroupMarkBadge } from '@/components/group/GroupMarkBadge';
import { Card, SectionTitle } from '@/components/ui/Card';
import { Switch } from '@/components/ui/Switch';
import { cn } from '@/lib/cn';
import type { Role, TeacherView } from '@/types/protocol';
import { hostCopy } from './copy';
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
  timer,
  onGroupSize,
  groupSizeBusy,
}: {
  timer: ReactNode;
  onGroupSize: (size: number | null) => void;
  groupSizeBusy: boolean;
  view: TeacherView;
  onOpenChat: (groupNo: number) => void;
  onToggleChat: (enabled: boolean) => void;
  chatBusy: boolean;
  offline: boolean;
}) {
  const g = hostCopy.groups;
  return (
    <Card className="min-w-0 p-4 sm:p-6">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <SectionTitle className="mr-auto">
          <Glyph name="pair" className="size-6 text-ok" />
          {g.title}
        </SectionTitle>
        <span
          className="tnum order-last inline-flex items-center gap-1.5 rounded-full bg-ok-soft py-1.5 pr-3 pl-2.5 text-sm font-extrabold whitespace-nowrap text-ok-ink max-sm:order-none"
          aria-live="polite"
        >
          <Glyph name="check" className="size-4" />
          {g.progress(view.doneGroups, view.groups.length)}
        </span>
        <div className="flex w-full flex-wrap items-center justify-between gap-x-5 gap-y-3 sm:w-auto sm:justify-start">
          <span className="flex items-center gap-2 text-sm font-extrabold text-ink-2">
            <Glyph name="people" className="size-5 text-unsure" />
            <span className="sr-only sm:not-sr-only">{hostCopy.groupSize.label}</span>
            <select
              value={view.groupSize ?? ''}
              disabled={offline || groupSizeBusy}
              aria-label={hostCopy.groupSize.label}
              onChange={(e) => onGroupSize(e.target.value === '' ? null : Number(e.target.value))}
              className="h-8 rounded-sm bg-surface px-2 text-sm font-extrabold text-ink shadow-soft ring-1 ring-line ring-inset focus:ring-2 focus:ring-brand disabled:opacity-60"
            >
              {hostCopy.groupSize.options.map((o) => (
                <option key={String(o.value)} value={o.value ?? ''}>
                  {o.label}
                </option>
              ))}
            </select>
          </span>
          <Switch
            className="flex-none"
            size="sm"
            checked={view.chatEnabled}
            onChange={onToggleChat}
            loading={chatBusy}
            disabled={offline}
            label={
              <span className="inline-flex items-center gap-1.5">
                <Glyph name="chat" className="size-4 text-brand" />
                {hostCopy.chat.label}
              </span>
            }
          />
        </div>
      </div>
      <div className="mt-4">{timer}</div>
      <ul className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(min(15rem,100%),1fr))] gap-3">
        {view.groups.map((group) => (
          <li
            key={group.groupNo}
            className={cn(
              'animate-fade-up rounded-lg p-4 ring-2 transition-colors duration-(--duration-slow) ring-inset',
              group.done ? 'bg-ok-soft ring-ok' : 'bg-surface-2/60 ring-line',
            )}
          >
            <h3
              className={cn(
                'mb-2.5 flex items-center justify-between gap-2 font-extrabold',
                group.done ? 'text-ok-ink' : 'text-unsure-ink',
              )}
            >
              <span className="flex min-w-0 items-center gap-2.5">
                {group.groupType !== 'all_help' ? (
                  <GroupMarkBadge groupNo={group.groupNo} size="md" />
                ) : null}
                <span className={cn(group.groupType !== 'all_help' && 'tnum text-lg')}>
                  {group.groupType === 'all_help' ? g.allHelp : g.group(group.groupNo)}
                </span>
              </span>
              {group.done ? (
                <span className="inline-flex animate-pop-in items-center gap-1 rounded-full bg-ok py-0.5 pr-2.5 pl-1.5 text-xs text-white dark:text-canvas">
                  <Glyph name="check" className="size-3.5" />
                  {g.done}
                </span>
              ) : null}
            </h3>
            <ul className="flex flex-col gap-1.5">
              {group.members.map((member, i) => (
                <li
                  key={`${member.name}-${i}`}
                  className="flex items-center justify-between gap-2 rounded-sm bg-surface px-3 py-2 text-[15px] font-bold shadow-soft"
                >
                  <PrivateName className="min-w-0 truncate">{member.name}</PrivateName>
                  <span
                    className={cn(
                      'shrink-0 rounded-full px-2.5 py-0.5 text-xs font-extrabold',
                      ROLE_BADGE[member.role],
                    )}
                  >
                    {g.roles[member.role]}
                  </span>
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
    </Card>
  );
}
