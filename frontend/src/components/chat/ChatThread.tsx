import { ArrowDown, Trash2 } from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import type { ChatMessageView } from '@/types/protocol';
import { chatCopy, formatChatTime } from './chat-copy';

const NEAR_BOTTOM_PX = 80;

/**
 * Scrollable message log. Sticks to the bottom while the reader is there (or when they send),
 * otherwise shows a "new messages" pill instead of yanking the scroll position.
 */
export function ChatThread({
  messages,
  renderName = (name) => name,
  onDelete,
  empty,
  className,
}: {
  messages: ChatMessageView[];
  /** Lets the host blur names in privacy mode. */
  renderName?: (name: string) => ReactNode;
  /** Teacher moderation; omitted for students. */
  onDelete?: (message: ChatMessageView) => void;
  empty?: ReactNode;
  className?: string;
}) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const stickRef = useRef(true);
  const lastHeightRef = useRef(0);
  const [showPill, setShowPill] = useState(false);
  const lastId = messages[messages.length - 1]?.id ?? 0;
  const lastMine = messages[messages.length - 1]?.mine ?? false;

  const scrollToBottom = (smooth: boolean) => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: smooth ? 'smooth' : 'auto' });
  };

  // First paint: start at the newest message.
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (el) lastHeightRef.current = el.clientHeight;
    scrollToBottom(false);
  }, []);

  // Keep pinned to the bottom when the container shrinks (e.g. mobile keyboard opens or composer grows).
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const pinIfSticking = () => {
      lastHeightRef.current = el.clientHeight;
      if (stickRef.current) scrollToBottom(false);
    };
    const observer =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(pinIfSticking) : null;
    observer?.observe(el);
    const vv = window.visualViewport;
    vv?.addEventListener('resize', pinIfSticking);
    return () => {
      observer?.disconnect();
      vv?.removeEventListener('resize', pinIfSticking);
    };
  }, []);

  useEffect(() => {
    if (lastId === 0) return;
    if (stickRef.current || lastMine) {
      stickRef.current = true;
      scrollToBottom(true);
    } else {
      setShowPill(true);
    }
  }, [lastId, lastMine]);

  const onScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    if (el.clientHeight !== lastHeightRef.current) {
      lastHeightRef.current = el.clientHeight;
      if (stickRef.current) scrollToBottom(false);
      return;
    }
    const near = el.scrollHeight - el.scrollTop - el.clientHeight < NEAR_BOTTOM_PX;
    stickRef.current = near;
    if (near) setShowPill(false);
  };

  return (
    <div className={cn('relative min-h-0 flex-1', className)}>
      <div
        ref={scrollRef}
        onScroll={onScroll}
        role="log"
        aria-live="polite"
        aria-relevant="additions"
        className="h-full overflow-y-auto overscroll-contain px-4 py-4 sm:px-5"
      >
        {messages.length === 0 ? (
          <div className="grid h-full place-items-center px-4 text-center text-sm text-muted">
            {empty ?? chatCopy.empty}
          </div>
        ) : (
          <ol className="flex flex-col gap-1">
            {messages.map((m, i) => {
              const prev = messages[i - 1];
              const sameAuthor =
                prev !== undefined &&
                prev.name === m.name &&
                prev.mine === m.mine &&
                prev.fromTeacher === m.fromTeacher &&
                prev.fromHelper === m.fromHelper;
              const showName = !m.mine && !sameAuthor;
              return (
                <li
                  key={m.id}
                  className={cn(
                    'group/msg flex animate-fade-up flex-col',
                    m.mine ? 'items-end' : 'items-start',
                    !sameAuthor && i > 0 && 'mt-2.5',
                  )}
                >
                  {showName ? (
                    <span className="mb-1 flex items-center gap-1.5 px-1 text-xs font-bold text-muted">
                      {m.fromTeacher ? (
                        <span className="rounded-full bg-ink px-2 py-0.5 text-[11px] text-canvas">
                          {chatCopy.teacherName}
                        </span>
                      ) : (
                        <>
                          {renderName(m.name)}
                          {/* A visiting おたすけ隊 helper: not one of the group, say so. */}
                          {m.fromHelper ? (
                            <span
                              className="rounded-full bg-unsure-soft px-1.5 py-px text-[10px] font-extrabold text-unsure-ink ring-1 ring-unsure/30 ring-inset"
                              title={chatCopy.helperAria}
                            >
                              {chatCopy.helperTag}
                            </span>
                          ) : null}
                        </>
                      )}
                    </span>
                  ) : null}
                  <div
                    className={cn(
                      'flex max-w-[85%] items-end gap-1.5',
                      m.mine && 'flex-row-reverse',
                    )}
                  >
                    <p
                      className={cn(
                        'rounded-2xl px-3.5 py-2 text-[15px] leading-relaxed break-words whitespace-pre-wrap',
                        m.deleted
                          ? 'bg-transparent px-1 text-sm text-faint italic ring-1 ring-line ring-inset'
                          : m.mine
                            ? 'rounded-br-md bg-brand text-white dark:text-canvas'
                            : m.fromTeacher
                              ? 'rounded-bl-md bg-help-soft text-help-ink ring-1 ring-help/30 ring-inset'
                              : 'rounded-bl-md bg-surface-2 text-ink',
                      )}
                    >
                      {m.deleted ? chatCopy.deleted : m.text}
                    </p>
                    <span className="tnum shrink-0 pb-0.5 text-[11px] text-faint">
                      {formatChatTime(m.at)}
                    </span>
                    {onDelete && !m.deleted ? (
                      <button
                        type="button"
                        onClick={() => onDelete(m)}
                        className="grid size-7 shrink-0 place-items-center rounded-full text-faint transition-[color,background-color,opacity] hover:bg-danger-soft hover:text-danger focus-visible:opacity-100 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover/msg:opacity-100"
                        aria-label={chatCopy.deleteAria(m.text)}
                      >
                        <Trash2 className="size-3.5" aria-hidden="true" />
                      </button>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </div>
      {showPill ? (
        <button
          type="button"
          onClick={() => {
            stickRef.current = true;
            scrollToBottom(true);
            setShowPill(false);
          }}
          className="absolute bottom-3 left-1/2 inline-flex -translate-x-1/2 animate-fade-up items-center gap-1 rounded-full bg-ink px-3.5 py-1.5 text-xs font-bold text-canvas shadow-pop"
        >
          <ArrowDown className="size-3.5" aria-hidden="true" />
          {chatCopy.newMessages}
        </button>
      ) : null}
    </div>
  );
}
