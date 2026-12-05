import type { ReactNode } from 'react';
import { HeroIcon } from './icons/HeroIcon';
import type { GlyphName } from './icons/glyphs';
import { Card } from './ui/Card';
import { SiteHeader } from './SiteHeader';

/** Full-page message for terminal states (room closed, not found, removed, …). */
export function MessageScreen({
  icon,
  tone,
  title,
  body,
  actions,
}: {
  icon: GlyphName;
  tone?: 'brand' | 'ok' | 'help' | 'danger' | 'neutral';
  title: string;
  body?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main className="safe-px mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-8 md:max-w-lg md:pb-[12vh]">
        <Card variant="glass" className="animate-fade-up p-7 text-center sm:p-9 md:px-10 md:py-11">
          <HeroIcon name={icon} tone={tone} className="mb-5" />
          <h1 className="text-2xl font-extrabold tracking-tight text-balance md:text-3xl">
            {title}
          </h1>
          {body ? (
            <div className="mt-3 leading-relaxed text-pretty text-muted md:mt-4 md:text-[17px]">
              {body}
            </div>
          ) : null}
          {actions ? <div className="mt-7 flex flex-col gap-2.5 md:mt-8">{actions}</div> : null}
        </Card>
      </main>
    </div>
  );
}
