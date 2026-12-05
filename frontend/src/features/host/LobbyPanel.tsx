import { AnimatePresence, m } from 'motion/react';
import { Glyph } from '@/components/icons/Glyph';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { cn } from '@/lib/cn';
import type { TeacherView } from '@/types/protocol';
import { hostCopy } from './copy';
import { formatRoomCode } from './logic';
import { PrivateName } from './privacy';
import { commonCopy } from '@/lib/commonCopy';

/**
 * The waiting room: who is here, and how to get in (one card). On wide screens it sits
 * under the control bar, beside 授業の設定, and fills the height left there; a long list
 * of names scrolls inside the card so the page itself never has to.
 */
export function LobbyPanel({
  view,
  url,
  onShowQr,
  onShowParticipants,
  className,
}: {
  view: TeacherView;
  url: string;
  onShowQr: () => void;
  onShowParticipants: () => void;
  className?: string;
}) {
  const c = hostCopy.lobby;
  const host = new URL(url).host;
  const empty = view.participants.length === 0;

  return (
    <Card variant="glass" className={cn('flex min-w-0 flex-col p-4 sm:p-5', className)}>
      {/* Header: who is here (left) and how to get in (right). */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        {/* One line at every count (no wrap when it reaches two digits): on phones the
            decorative icon goes and the count reads "/ 50", so 管理 never leaves the card. */}
        <div className="flex w-full min-w-0 items-center gap-3 sm:w-auto">
          <span className="hidden size-10 shrink-0 place-items-center rounded-full bg-brand-soft text-brand-ink sm:grid">
            <Glyph name="door" className="size-5" />
          </span>
          <h2 className="flex min-w-0 items-baseline gap-2 whitespace-nowrap">
            <span className="min-w-0 truncate text-base font-extrabold text-ink sm:text-lg">
              {c.title}
            </span>
            <span
              className="tnum shrink-0 text-2xl leading-none font-extrabold text-brand sm:text-3xl"
              aria-live="polite"
            >
              {view.totalJoined}
            </span>
            <span className="tnum shrink-0 text-[13px] font-bold text-ink-2 sm:text-sm">
              <span className="hidden sm:inline">{c.countOf(view.maxParticipants)}</span>
              <span className="sm:hidden" aria-hidden="true">
                / {view.maxParticipants}
              </span>
              <span className="sr-only sm:hidden">{c.countOf(view.maxParticipants)}</span>
            </span>
          </h2>
          <Button
            size="sm"
            variant="ghost"
            className="ml-auto shrink-0 sm:ml-0"
            onClick={onShowParticipants}
            disabled={empty}
          >
            {c.manage}
          </Button>
        </div>
        {/* The room code must stay readable: on the narrowest phones (< 360px) the QR button
            goes under it instead of covering its last digits. Other phones: the code column
            never shrinks below the code (its label, sized 0, takes no say in the width), so
            a long button label (EN「Show QR code」at 360px) wraps to the next row rather
            than overlapping the code; the column's huge grow keeps the button at its size, and
            the inset sits on the column so a wrapped button has even sides. */}
        <div className="flex w-full min-w-0 items-center gap-3 rounded-lg bg-surface-2/80 py-1.5 pr-1.5 pl-3.5 ring-1 ring-line ring-inset max-[359px]:flex-col max-[359px]:items-stretch max-[359px]:gap-1.5 max-sm:flex-wrap max-sm:gap-y-1.5 max-sm:pl-1.5 sm:ml-auto sm:w-auto">
          <div className="min-w-0 flex-1 leading-tight max-[359px]:pt-0.5 max-[359px]:pr-2 max-sm:flex-[999_0_auto] max-sm:pl-2">
            <span className="block truncate text-[11px] font-bold text-muted max-sm:w-0 max-sm:min-w-full">
              {c.howToJoin}
              {commonCopy.sep}
              {c.joinAt(host)}
            </span>
            <span className="tnum block text-2xl font-extrabold tracking-[0.06em] whitespace-nowrap text-ink">
              {formatRoomCode(view.roomCode)}
            </span>
          </div>
          <Button
            variant={empty ? 'primary' : 'secondary'}
            className="shrink-0 max-sm:grow"
            onClick={onShowQr}
            icon={<Glyph name="phoneQr" className="size-5" />}
          >
            {hostCopy.showQr}
          </Button>
        </div>
      </div>

      {/*
        The seats: a frame of fixed size from the start, so the card never changes shape
        as students arrive. Wide screens: it fills the height left beside 授業の設定 (room
        for all 50 on a laptop); smaller screens: a fixed height that scrolls inside.
      */}
      <div className="relative mt-3 h-60 min-h-0 overflow-y-auto overscroll-contain rounded-lg bg-surface-2/50 p-2 ring-1 ring-line ring-inset lg:h-auto lg:flex-1">
        {empty ? (
          <div className="absolute inset-0 grid place-items-center p-4">
            <p className="flex max-w-sm flex-col items-center gap-2 text-center text-sm font-bold text-faint">
              <Glyph name="hourglass" className="size-6" />
              {c.emptyShort}
            </p>
          </div>
        ) : (
          <ul
            className="grid grid-cols-[repeat(auto-fill,minmax(6.5rem,1fr))] gap-1"
            aria-label={hostCopy.misc.joinedStudents}
          >
            <AnimatePresence initial={false}>
              {view.participants.map((p) => (
                <m.li
                  key={p.id}
                  initial={{ opacity: 0, scale: 0.85 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.85 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 32 }}
                  className={cn(
                    'flex h-7 min-w-0 items-center gap-1.5 rounded-md pr-2 pl-2 text-[13px] font-bold ring-1 ring-inset',
                    p.online
                      ? 'bg-surface text-ink shadow-soft ring-line'
                      : 'bg-surface-2 text-faint ring-line',
                  )}
                  title={p.online ? undefined : c.offline}
                >
                  <span
                    className={cn('size-2 shrink-0 rounded-full', p.online ? 'bg-ok' : 'bg-none')}
                    aria-label={
                      p.online
                        ? hostCopy.participantsModal.online
                        : hostCopy.participantsModal.offline
                    }
                    role="img"
                  />
                  <PrivateName className="min-w-0 truncate">{p.name}</PrivateName>
                </m.li>
              ))}
            </AnimatePresence>
          </ul>
        )}
      </div>
    </Card>
  );
}
