import { MessageCircle } from 'lucide-react';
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
}: {
  view: TeacherView;
  onOpenChat: (groupNo: number) => void;
  onToggleChat: (enabled: boolean) => void;
  chatBusy: boolean;
  offline: boolean;
}) {
  const g = hostCopy.groups;
  return (
    <Card className="p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SectionTitle>{g.title}</SectionTitle>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          <Switch
            size="sm"
            checked={view.chatEnabled}
            onChange={onToggleChat}
            loading={chatBusy}
            disabled={offline}
            label={hostCopy.chat.labelWithEmoji}
          />
          <span
            className="tnum rounded-full bg-ok-soft px-3 py-1.5 text-sm font-extrabold text-ok-ink"
            aria-live="polite"
          >
            {g.progress(view.doneGroups, view.groups.length)}
          </span>
        </div>
      </div>
      <ul className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] gap-3">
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
              <span className={cn(group.groupType !== 'all_help' && 'tnum text-lg')}>
                {group.groupType === 'all_help' ? g.allHelp : g.group(group.groupNo)}
              </span>
              {group.done ? (
                <span className="animate-pop-in rounded-full bg-ok px-2.5 py-0.5 text-xs text-white dark:text-canvas">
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
