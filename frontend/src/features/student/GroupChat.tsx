import { ChevronRight, MessageCircle } from 'lucide-react';
import { Glyph } from '@/components/icons/Glyph';
import { useState } from 'react';
import { ChatComposer } from '@/components/chat/ChatComposer';
import { ChatThread } from '@/components/chat/ChatThread';
import { chatCopy } from '@/components/chat/chat-copy';
import { Modal } from '@/components/ui/Modal';
import { cn } from '@/lib/cn';
import type { ChatMessageView } from '@/types/protocol';
import { commonCopy } from '@/lib/commonCopy';

/**
 * Entry point + sheet for the group chat. `messages` is null when the teacher turned chat
 * off; an open sheet then stays (read-only) so nobody loses context mid-sentence.
 */
export function GroupChat({
  messages,
  groupLabel,
  disabled,
  onSend,
}: {
  messages: ChatMessageView[] | null;
  groupLabel: string;
  disabled: boolean;
  onSend: (text: string) => Promise<boolean>;
}) {
  const [open, setOpen] = useState(false);
  const [lastKnown, setLastKnown] = useState<ChatMessageView[]>(messages ?? []);
  // Server timestamps: unread survives rematches, where message ids restart.
  const [seenAt, setSeenAt] = useState(0);
  if (messages && messages !== lastKnown) setLastKnown(messages);

  const list = messages ?? lastKnown;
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
        title={
          <span className="flex items-center gap-2">
            <Glyph name="chat" className="size-6 text-brand" />
            {`${chatCopy.title}${commonCopy.paren(groupLabel)}`}
          </span>
        }
        description={chatCopy.notice}
        size="md"
        className="h-[min(88dvh,760px)]"
        bodyClassName="flex flex-col overflow-hidden p-0 sm:p-0"
      >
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
        {messages ? (
          <ChatComposer onSend={onSend} disabled={disabled} quickPhrases={chatCopy.quickPhrases} />
        ) : (
          <p
            className="border-t border-line bg-surface-2 px-4 py-4 text-center text-sm font-bold text-muted"
            role="status"
          >
            {chatCopy.turnedOff}
          </p>
        )}
      </Modal>
    </>
  );
}
