import { useId, useState, type SyntheticEvent } from 'react';
import { HeroIcon } from '@/components/icons/HeroIcon';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/cn';
import { NAME_MAX_LEN } from '@/types/protocol';
import { studentCopy } from './copy';
import { cleanNameInput } from './logic';

/** Port of the prototype's login view; also used for renaming. */
export function NameEntry({
  initialName,
  onSubmit,
  busy,
  mode = 'join',
  onCancel,
  serverError,
}: {
  initialName: string;
  onSubmit: (name: string) => void;
  busy?: boolean;
  mode?: 'join' | 'rename';
  onCancel?: () => void;
  serverError?: string | null;
}) {
  const c = studentCopy.login;
  const inputId = useId();
  const errorId = useId();
  const [name, setName] = useState(initialName);
  const [localError, setLocalError] = useState<string | null>(null);
  const error = localError ?? serverError ?? null;

  const handleSubmit = (event: SyntheticEvent) => {
    event.preventDefault();
    const cleaned = cleanNameInput(name);
    if (!cleaned) {
      setLocalError(c.emptyName);
      return;
    }
    setLocalError(null);
    onSubmit(cleaned);
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col items-center text-center">
      <HeroIcon name={c.glyph} className="mb-4" />
      <h1 className="text-2xl font-extrabold tracking-tight">{c.title}</h1>
      <label htmlFor={inputId} className="mt-2 text-[15px] leading-relaxed text-muted">
        {c.sub}
      </label>
      <input
        id={inputId}
        type="text"
        value={name}
        onChange={(e) => {
          setName(e.target.value);
          if (localError) setLocalError(null);
        }}
        placeholder={c.placeholder}
        maxLength={NAME_MAX_LEN}
        autoComplete="off"
        autoCapitalize="off"
        enterKeyHint="go"
        autoFocus
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className={cn(
          'mt-6 h-14 w-full rounded-md bg-surface px-4 text-center text-lg font-bold text-ink shadow-soft ring-2 ring-line outline-none ring-inset placeholder:font-medium placeholder:text-faint',
          'transition-shadow duration-(--duration-fast) focus:ring-brand focus-visible:outline-none',
          error && 'ring-danger',
        )}
      />
      <div className="mt-1.5 flex min-h-6 w-full items-center justify-between gap-3 px-1 text-xs">
        <span id={errorId} role={error ? 'alert' : undefined} className="font-bold text-danger">
          {error}
        </span>
        <span className="tnum text-faint">
          {name.length} / {NAME_MAX_LEN}
        </span>
      </div>
      <Button type="submit" size="lg" block loading={busy} className="mt-3">
        {mode === 'join' ? c.submit : c.renameSubmit}
      </Button>
      {onCancel ? (
        <Button variant="ghost" size="md" block className="mt-2" onClick={onCancel}>
          {c.renameCancel}
        </Button>
      ) : null}
    </form>
  );
}
