import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Glyph } from '@/components/icons/Glyph';
import { useContext } from 'react';
import { ChatComposer } from '@/components/chat/ChatComposer';
import { ChatThread } from '@/components/chat/ChatThread';
import { chatCopy } from '@/components/chat/chat-copy';
import { Modal } from '@/components/ui/Modal';
import type { ChatMessageView, GroupView, WatchedChat } from '@/types/protocol';
import { hostCopy } from './copy';
import { PrivateName } from './privacy';
import { PrivacyContext } from './privacy-context';
import { commonCopy } from '@/lib/commonCopy';

/** Teacher's view into one group's chat: read, post as 先生, delete, step between groups. */
export function ChatMonitor({
  group,
  groups,
  watched,
  chatEnabled,
  offline,
  onClose,
  onNavigate,
  onSend,
  onDelete,
}: {
  group: GroupView | null;
  groups: GroupView[];
  watched: WatchedChat | null;
  chatEnabled: boolean;
  offline: boolean;
  onClose: () => void;
  onNavigate: (groupNo: number) => void;
  onSend: (text: string) => Promise<boolean>;
  onDelete: (message: ChatMessageView) => void;
}) {
  const c = hostCopy.chat;
  const privacy = useContext(PrivacyContext);
  const label = group
    ? group.groupType === 'all_help'
      ? hostCopy.groups.allHelp
      : hostCopy.groups.group(group.groupNo)
    : '';
  const index = group ? groups.findIndex((g) => g.groupNo === group.groupNo) : -1;
  const prev = index > 0 ? groups[index - 1] : undefined;
  const next = index >= 0 && index < groups.length - 1 ? groups[index + 1] : undefined;
  // Messages arrive with the next state after host.watch_chat; until then show a skeleton.
  const messages = watched && group && watched.groupNo === group.groupNo ? watched.messages : null;

  return (
    <Modal
      open={group !== null}
      onClose={onClose}
      title={
        <span className="flex items-center gap-2">
          <Glyph name="chat" className="size-6 text-brand" />
          {c.monitorTitle(label)}
        </span>
      }
      description={c.monitorDescription}
      size="lg"
      mobileFullScreen
      className="sm:h-[min(88dvh,820px)]"
      bodyClassName="flex flex-col overflow-hidden p-0 sm:p-0"
    >
      <div className="flex items-center gap-2 border-y border-line bg-surface-2/60 px-4 py-2.5 sm:px-5">
        <button
          type="button"
          onClick={() => prev && onNavigate(prev.groupNo)}
          disabled={!prev}
          aria-label={c.prevGroup}
          className="grid size-9 shrink-0 place-items-center rounded-full text-ink-2 hover:bg-surface-3 disabled:opacity-30"
        >
          <ChevronLeft className="size-5" aria-hidden="true" />
        </button>
        <ul
          className="flex min-w-0 flex-1 flex-wrap items-center justify-center gap-1.5"
          aria-label={hostCopy.misc.members}
        >
          {group?.members.map((m, i) => (
            <li
              key={`${m.name}-${i}`}
              className="rounded-full bg-surface px-3 py-1 text-sm font-bold text-ink ring-1 ring-line"
            >
              <PrivateName>{m.name}</PrivateName>
            </li>
          ))}
        </ul>
        <button
          type="button"
          onClick={() => next && onNavigate(next.groupNo)}
          disabled={!next}
          aria-label={c.nextGroup}
          className="grid size-9 shrink-0 place-items-center rounded-full text-ink-2 hover:bg-surface-3 disabled:opacity-30"
        >
          <ChevronRight className="size-5" aria-hidden="true" />
        </button>
      </div>

      {messages ? (
        <ChatThread
          key={group?.groupNo}
          messages={messages}
          onDelete={onDelete}
          renderName={(name) => <PrivateName>{name}</PrivateName>}
          className={privacy ? '[&_li_p]:blur-[6px] [&_li_p]:select-none' : undefined}
        />
      ) : (
        <div
          className="flex flex-1 flex-col gap-3 p-5"
          role="status"
          aria-label={commonCopy.loading}
        >
          <div className="h-10 w-2/3 animate-pulse rounded-2xl bg-surface-2" />
          <div className="ml-auto h-10 w-1/2 animate-pulse rounded-2xl bg-surface-2" />
          <div className="h-10 w-3/5 animate-pulse rounded-2xl bg-surface-2" />
        </div>
      )}

      {chatEnabled ? (
        <ChatComposer
          onSend={onSend}
          disabled={offline}
          placeholder={chatCopy.teacherPlaceholder}
        />
      ) : (
        <p
          className="shrink-0 border-t border-line bg-surface-2 px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] text-center text-sm font-bold text-muted sm:pb-4"
          role="status"
        >
          {c.offNotice}
        </p>
      )}
    </Modal>
  );
}
