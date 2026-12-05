import { ChevronRight, MessageCircle } from 'lucide-react';
import { Glyph } from '@/components/icons/Glyph';
import { useId, useState } from 'react';
import { useKeptMessages } from './useKeptMessages';
import { ChatComposer } from '@/components/chat/ChatComposer';
import { ChatThread } from '@/components/chat/ChatThread';
import { chatCopy } from '@/components/chat/chat-copy';
import { Modal } from '@/components/ui/Modal';
import { cn } from '@/lib/cn';
import type { ChatMessageView } from '@/types/protocol';
import { commonCopy } from '@/lib/commonCopy';

type GroupChatProps = {
  /** null when the teacher turned chat off. */
  messages: ChatMessageView[] | null;
  groupLabel: string;
  disabled: boolean;
  onSend: (text: string) => Promise<boolean>;
};

function ChatTitle({ groupLabel }: { groupLabel: string }) {
  return (
    <span className="flex items-center gap-2">
      <Glyph name="chat" className="size-6 shrink-0 text-brand" />
      {`${chatCopy.title}${commonCopy.paren(groupLabel)}`}
    </span>
  );
}

/** Thread + composer (or the read-only notice once the teacher turned chat off). */
function ChatBody({
  list,
  live,
  disabled,
  onSend,
}: {
  list: ChatMessageView[];
  live: boolean;
  disabled: boolean;
  onSend: (text: string) => Promise<boolean>;
}) {
  return (
    <>
      <ChatThread
        messages={list}
        empty={
          <span>
            {chatCopy.empty}
            <br />
            {chatCopy.emptyStudentHint}
          </span>
        }
      />
      {live ? (
        <ChatComposer onSend={onSend} disabled={disabled} quickPhrases={chatCopy.quickPhrases} />
      ) : (
        <p
          className="shrink-0 border-t border-line bg-surface-2 px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] text-center text-sm font-bold text-muted sm:pb-4"
          role="status"
        >
          {chatCopy.turnedOff}
        </p>
      )}
    </>
  );
}

/**
 * Phones and tablets: entry button + sheet for the group chat. When the teacher turns chat
 * off the entry disappears, but an open sheet stays (read-only).
 */
export function GroupChat({ messages, groupLabel, disabled, onSend }: GroupChatProps) {
  const [open, setOpen] = useState(false);
  const list = useKeptMessages(messages);
  // Server timestamps: unread survives rematches, where message ids restart.
  const [seenAt, setSeenAt] = useState(0);

  const newest = list.reduce((max, m) => Math.max(max, m.at), 0);
  if (open && newest > seenAt) setSeenAt(newest);
  const unread = open ? 0 : list.filter((m) => !m.mine && !m.deleted && m.at > seenAt).length;
  const latest = [...list].reverse().find((m) => !m.deleted);

  if (!messages && !open) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          'mt-4 flex w-full items-center gap-3 rounded-lg bg-surface px-4 py-3 text-left shadow-soft ring-1 ring-line transition-[transform,box-shadow] ring-inset active:scale-[0.99]',
          unread > 0 && 'ring-2 ring-brand',
        )}
        aria-label={`${chatCopy.open}${unread > 0 ? commonCopy.paren(chatCopy.unread(unread)) : ''}`}
      >
        <span className="relative grid size-10 shrink-0 place-items-center rounded-full bg-brand-soft text-brand-ink">
          <MessageCircle className="size-5" aria-hidden="true" />
          {unread > 0 ? (
            <span className="tnum absolute -top-1 -right-1 grid min-w-5 animate-pop-in place-items-center rounded-full bg-danger px-1 text-[11px] font-extrabold text-white">
              {unread > 9 ? '9+' : unread}
            </span>
          ) : null}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-extrabold text-ink">{chatCopy.open}</span>
          <span className="block truncate text-sm text-muted">
            {latest
              ? `${latest.mine ? chatCopy.you : latest.fromTeacher ? chatCopy.teacherName : latest.name}${commonCopy.colon}${latest.text}`
              : chatCopy.emptyStudentHint}
          </span>
        </span>
        <ChevronRight className="size-5 shrink-0 text-faint" aria-hidden="true" />
      </button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={<ChatTitle groupLabel={groupLabel} />}
        description={chatCopy.notice}
        size="md"
        mobileFullScreen
        className="sm:h-[min(88dvh,760px)]"
        bodyClassName="flex flex-col overflow-hidden p-0 sm:p-0"
      >
        <ChatBody list={list} live={messages !== null} disabled={disabled} onSend={onSend} />
      </Modal>
    </>
  );
}

/**
 * Wide screens: the chat sits next to the group card, always open, and scrolls on its own.
 * Solid (closely read content, CLAUDE.md §8.1). It fills the height MatchResult's
 * viewport-locked row gives it (`h-full min-h-0`), so only its thread scrolls. The parent
 * decides when to show it and keeps the message history (`useKeptMessages`), so a layout
 * switch (window resize) never loses a read-only thread.
 */
export function GroupChatPanel({
  list,
  live,
  groupLabel,
  disabled,
  onSend,
  className,
}: Omit<GroupChatProps, 'messages'> & {
  /** Current messages, or the last ones seen once the teacher turned chat off. */
  list: ChatMessageView[];
  live: boolean;
  className?: string;
}) {
  const titleId = useId();
  const noticeId = useId();
  return (
    <section
      aria-labelledby={titleId}
      aria-describedby={noticeId}
      className={cn(
        'flex flex-col overflow-hidden rounded-xl bg-surface shadow-card ring-1 ring-line/70',
        className,
      )}
    >
      <header className="shrink-0 border-b border-line px-5 pt-4 pb-3">
        <h2 id={titleId} className="text-lg font-extrabold tracking-tight text-ink">
          <ChatTitle groupLabel={groupLabel} />
        </h2>
        <p id={noticeId} className="mt-1 text-[13px] leading-relaxed text-muted">
          {chatCopy.notice}
        </p>
      </header>
      <ChatBody list={list} live={live} disabled={disabled} onSend={onSend} />
    </section>
  );
}
