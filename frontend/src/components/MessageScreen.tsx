import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Card } from './ui/Card';
import { Logo } from './Logo';

/** Full-page message for terminal states (room closed, not found, removed, …). */
export function MessageScreen({
  emoji,
  title,
  body,
  actions,
}: {
  emoji: string;
  title: string;
  body?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <main className="safe-px flex min-h-dvh flex-col items-center py-6">
      <Link to="/" className="rounded-md" aria-label="トップへ戻る">
        <Logo />
      </Link>
      <div className="flex w-full flex-1 items-center justify-center py-8">
        <Card className="w-full max-w-md animate-fade-up p-7 text-center sm:p-9">
          <div className="mb-3 text-6xl" aria-hidden="true">
            {emoji}
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-balance">{title}</h1>
          {body ? <div className="mt-3 leading-relaxed text-pretty text-muted">{body}</div> : null}
          {actions ? <div className="mt-7 flex flex-col gap-2.5">{actions}</div> : null}
        </Card>
      </div>
    </main>
  );
}
