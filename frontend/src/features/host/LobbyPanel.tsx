import { AnimatePresence, m } from 'motion/react';
import type { ReactNode } from 'react';
import { Glyph } from '@/components/icons/Glyph';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { cn } from '@/lib/cn';
import type { TeacherView } from '@/types/protocol';
import { hostCopy } from './copy';
import { formatRoomCode } from './logic';
import { PrivateName } from './privacy';

/**
 * The lobby: who is here, and how to get in — side by side with 授業の設定 on wide
 * screens, stacked compactly on a phone. The join instructions live inside the waiting
 * room card (one card instead of two).
 */
export function LobbyPanel({
  view,
  url,
  onShowQr,
  onShowParticipants,
  settings,
}: {
  view: TeacherView;
  url: string;
  onShowQr: () => void;
  onShowParticipants: () => void;
  /** The 授業の設定 card. */
  settings: ReactNode;
}) {
  const c = hostCopy.lobby;
  const host = new URL(url).host;
  const empty = view.participants.length === 0;

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 sm:gap-5 lg:grid-cols-[minmax(0,1fr)_400px]">
      <Card className="flex min-w-0 flex-col p-4 sm:p-6 lg:min-h-full">
        <div className="flex items-center gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-soft text-brand-ink">
            <Glyph name="door" className="size-5" />
          </span>
          <h2 className="flex min-w-0 items-baseline gap-2 whitespace-nowrap">
            <span className="text-base font-extrabold text-ink sm:text-lg">{c.title}</span>
            <span
              className="tnum text-2xl leading-none font-extrabold text-brand sm:text-3xl"
              aria-live="polite"
            >
              {view.totalJoined}
            </span>
            <span className="text-[13px] font-bold text-ink-2 sm:text-sm">{c.countSuffix}</span>
          </h2>
          {!empty ? (
            <Button size="sm" variant="ghost" className="ml-auto" onClick={onShowParticipants}>
              {c.manage}
            </Button>
          ) : null}
        </div>

        {/* How to join: code + QR, in one strip. */}
        <div className="mt-4 flex flex-col gap-3 rounded-lg bg-surface-2/80 p-3 ring-1 ring-line ring-inset sm:flex-row sm:items-center sm:gap-4 sm:pl-4">
          <div className="flex min-w-0 flex-1 flex-col gap-1 min-[420px]:flex-row min-[420px]:items-center min-[420px]:gap-3">
            <div className="shrink-0">
              <span className="block text-[11px] font-bold text-muted">{c.howToJoin}</span>
              <span className="tnum block text-3xl leading-tight font-extrabold tracking-[0.06em] text-ink">
                {formatRoomCode(view.roomCode)}
              </span>
            </div>
            <p className="min-w-0 text-[13px] leading-snug break-all text-muted min-[420px]:border-l min-[420px]:border-line min-[420px]:pl-3">
              {c.joinVia(host)}
            </p>
          </div>
          <Button
            variant={empty ? 'primary' : 'secondary'}
            className="shrink-0"
            onClick={onShowQr}
            icon={<Glyph name="phoneQr" className="size-5" />}
          >
            {hostCopy.showQr}
          </Button>
        </div>

        {empty ? (
          <p className="mt-4 flex items-center gap-2 text-sm font-bold text-faint">
            <Glyph name="hourglass" className="size-4" />
            {c.emptyShort}
          </p>
        ) : (
          <ul className="mt-4 flex flex-wrap gap-2" aria-label="入室している生徒">
            <AnimatePresence initial={false}>
              {view.participants.map((p) => (
                <m.li
                  key={p.id}
                  initial={{ opacity: 0, scale: 0.85, y: 6 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.85 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 32 }}
                  className={cn(
                    'inline-flex items-center gap-2 rounded-full py-1.5 pr-3.5 pl-2.5 text-[15px] font-bold ring-1 ring-inset',
                    p.online
                      ? 'bg-surface text-ink shadow-soft ring-line'
                      : 'bg-surface-2 text-faint ring-line',
                  )}
                  title={p.online ? undefined : c.offline}
                >
                  <span
                    className={cn('size-2 shrink-0 rounded-full', p.online ? 'bg-ok' : 'bg-none')}
                    aria-label={p.online ? 'オンライン' : 'オフライン'}
                    role="img"
                  />
                  <PrivateName className="max-w-[14rem] truncate">{p.name}</PrivateName>
                </m.li>
              ))}
            </AnimatePresence>
          </ul>
        )}
        <p className="mt-auto pt-4 text-[13px] text-muted">{c.hint}</p>
      </Card>

      {settings}
    </div>
  );
}
