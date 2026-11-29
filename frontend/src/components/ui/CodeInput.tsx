import {
  useEffect,
  useRef,
  type ClipboardEvent,
  type KeyboardEvent,
  type ChangeEvent,
} from 'react';
import { cn } from '@/lib/cn';
import { normalizeDigits } from '@/lib/roomCode';
import { ROOM_CODE_LENGTH } from '@/types/protocol';
import { commonCopy } from '@/lib/commonCopy';

export interface CodeInputProps {
  value: string;
  onChange: (value: string) => void;
  onComplete?: (value: string) => void;
  disabled?: boolean;
  invalid?: boolean;
  autoFocus?: boolean;
  length?: number;
  label: string;
  describedBy?: string;
  /** id of the first box, so callers can focus it. */
  id?: string;
}

/** OTP-style segmented input: paste, Backspace/arrow navigation, numeric keyboard. */
export function CodeInput({
  value,
  onChange,
  onComplete,
  disabled,
  invalid,
  autoFocus,
  length = ROOM_CODE_LENGTH,
  label,
  describedBy,
  id,
}: CodeInputProps) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const digits = Array.from({ length }, (_, i) => value[i] ?? '');
  // Focus moves happen synchronously, before the parent re-renders with the new value,
  // so focus guards read the latest value from this ref instead of the prop.
  const valueRef = useRef(value);
  useEffect(() => {
    valueRef.current = value;
  }, [value]);

  const update = (next: string) => {
    valueRef.current = next;
    onChange(next);
  };

  const focusAt = (index: number) => {
    const el = refs.current[Math.max(0, Math.min(length - 1, index))];
    el?.focus();
    el?.select();
  };

  const commit = (next: string, focusIndex: number) => {
    const clipped = next.slice(0, length);
    update(clipped);
    if (clipped.length === length) {
      refs.current[length - 1]?.blur();
      onComplete?.(clipped);
    } else {
      focusAt(focusIndex);
    }
  };

  const handleChange = (index: number, event: ChangeEvent<HTMLInputElement>) => {
    const incoming = normalizeDigits(event.target.value);
    if (!incoming) return;
    // Typing over a filled box or receiving autofill of several digits at once.
    const before = valueRef.current.slice(0, index);
    const next = (before + incoming).slice(0, length);
    commit(next, next.length);
  };

  const handleKeyDown = (index: number, event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Backspace') {
      event.preventDefault();
      const current = valueRef.current;
      if (current[index]) {
        update(current.slice(0, index));
        focusAt(index);
      } else if (index > 0) {
        update(current.slice(0, index - 1));
        focusAt(index - 1);
      }
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      focusAt(index - 1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      focusAt(Math.min(index + 1, valueRef.current.length));
    } else if (event.key === 'Enter' && valueRef.current.length === length) {
      onComplete?.(valueRef.current);
    }
  };

  const handlePaste = (event: ClipboardEvent<HTMLInputElement>) => {
    const pasted = normalizeDigits(event.clipboardData.getData('text'));
    if (!pasted) return;
    event.preventDefault();
    commit(pasted, pasted.length);
  };

  return (
    <div role="group" aria-label={label} className="flex justify-center gap-1.5 sm:gap-2.5">
      {digits.map((digit, i) => (
        <input
          key={i}
          id={i === 0 ? id : undefined}
          ref={(el) => {
            refs.current[i] = el;
          }}
          value={digit}
          onChange={(e) => handleChange(i, e)}
          onKeyDown={(e) => handleKeyDown(i, e)}
          onPaste={handlePaste}
          onFocus={(e) => {
            // Never let the caret land past the first empty box.
            const filled = valueRef.current.length;
            if (i > filled) focusAt(filled);
            else e.currentTarget.select();
          }}
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete={i === 0 ? 'one-time-code' : 'off'}
          enterKeyHint="go"
          maxLength={length}
          disabled={disabled}
          autoFocus={autoFocus && i === 0}
          aria-label={commonCopy.digit(label, i + 1)}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          className={cn(
            'tnum h-16 w-[13vw] max-w-14 min-w-10 rounded-md bg-surface text-center text-3xl font-extrabold text-ink caret-brand shadow-soft ring-2 ring-line outline-none ring-inset sm:h-[4.5rem] sm:max-w-16 sm:text-4xl',
            'transition-[box-shadow,background-color] duration-(--duration-fast) focus:ring-brand focus-visible:outline-none',
            digit && 'ring-line-strong',
            invalid && 'bg-danger-soft/40 ring-danger',
            disabled && 'opacity-70',
            i === 2 && 'mr-2 sm:mr-3',
          )}
        />
      ))}
    </div>
  );
}
