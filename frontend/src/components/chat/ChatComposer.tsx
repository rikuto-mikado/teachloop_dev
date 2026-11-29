import { SendHorizontal } from 'lucide-react';
import { Glyph } from '@/components/icons/Glyph';
import type { GlyphName } from '@/components/icons/glyphs';
import { useRef, useState, type KeyboardEvent } from 'react';
import { cn } from '@/lib/cn';
import { CHAT_MAX_LEN } from '@/types/protocol';
import { Spinner } from '../ui/Spinner';
import { chatCopy } from './chat-copy';

/**
 * Message input. Enter sends — but never while a Japanese IME is composing (Enter there
 * confirms the conversion). Quick phrases send in one tap.
 */
export function ChatComposer({
  onSend,
  disabled,
  placeholder = chatCopy.placeholder,
  quickPhrases,
  autoFocus,
}: {
  onSend: (text: string) => Promise<boolean>;
  disabled?: boolean;
  placeholder?: string;
  quickPhrases?: readonly { glyph: GlyphName; text: string }[];
  autoFocus?: boolean;
}) {
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const trimmed = text.trim();

  const send = async (value: string, fromInput: boolean) => {
    const v = value.trim();
    if (!v || sending || disabled) return;
    setSending(true);
    const ok = await onSend(v);
    setSending(false);
    if (ok && fromInput) setText('');
    inputRef.current?.focus({ preventScroll: true });
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== 'Enter') return;
    // keyCode 229 = IME processing (Safari reports isComposing=false on the final Enter).
    // eslint-disable-next-line @typescript-eslint/no-deprecated -- the only reliable IME signal on Safari
    if (e.nativeEvent.isComposing || e.keyCode === 229) return;
    e.preventDefault();
    void send(text, true);
  };

  return (
    <div className="border-t border-line bg-surface px-3 pt-2.5 pb-3 sm:px-4">
      {quickPhrases ? (
        <div className="-mx-3 mb-2 flex [scrollbar-width:none] gap-1.5 overflow-x-auto px-3 pb-0.5 sm:-mx-4 sm:px-4">
          {quickPhrases.map((phrase) => (
            <button
              key={phrase.text}
              type="button"
              disabled={disabled || sending}
              onClick={() => void send(phrase.text, false)}
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-surface-2 pr-3.5 pl-2.5 text-sm font-bold whitespace-nowrap text-ink-2 ring-1 ring-line transition-[background-color,transform] ring-inset hover:bg-brand-soft hover:text-brand-ink active:scale-95 disabled:opacity-50"
            >
              <Glyph name={phrase.glyph} className="size-4 text-brand" />
              {phrase.text}
            </button>
          ))}
        </div>
      ) : null}
      <div className="flex items-center gap-2">
        <input
          ref={inputRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder={placeholder}
          maxLength={CHAT_MAX_LEN}
          disabled={disabled}
          autoFocus={autoFocus}
          enterKeyHint="send"
          autoComplete="off"
          aria-label={placeholder}
          className="h-12 min-w-0 flex-1 rounded-full bg-surface-2 px-4 text-[16px] text-ink ring-2 ring-transparent outline-none ring-inset placeholder:text-faint focus:bg-surface focus:ring-brand disabled:opacity-60"
        />
        <button
          type="button"
          onClick={() => void send(text, true)}
          disabled={!trimmed || sending || disabled}
          aria-label={chatCopy.send}
          className={cn(
            'grid size-12 shrink-0 place-items-center rounded-full transition-[background-color,transform,opacity] active:scale-95',
            trimmed && !disabled
              ? 'bg-brand text-white shadow-soft dark:text-canvas'
              : 'bg-surface-3 text-faint',
          )}
        >
          {sending ? (
            <Spinner className="text-lg" />
          ) : (
            <SendHorizontal className="size-5" aria-hidden="true" />
          )}
        </button>
      </div>
    </div>
  );
}
