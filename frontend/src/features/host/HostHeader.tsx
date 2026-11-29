import { Copy, Lock, LockOpen, MoreHorizontal, Users, XCircle } from 'lucide-react';
import { Link } from 'react-router';
import { LogoMark } from '@/components/Logo';
import { Button } from '@/components/ui/Button';
import { Menu } from '@/components/ui/Menu';
import { cn } from '@/lib/cn';
import type { ConnectionState } from '@/lib/socket';
import type { Status, TeacherView } from '@/types/protocol';
import { hostCopy, statusLabel } from './copy';
import type { BusyKey } from './HostConsole';
import { formatRoomCode } from './logic';

const PILL: Record<Status, string> = {
  WAITING: 'bg-surface-3 text-ink-2',
  ANSWERING: 'bg-unsure-soft text-unsure-ink',
  MATCHED: 'bg-ok-soft text-ok-ink',
  ENDED: 'bg-danger-soft text-danger-ink',
};

export function HostHeader({
  roomCode,
  view,
  connection,
  privacy,
  busy,
  onTogglePrivacy,
  onShowQr,
  onCopyInvite,
  onShowParticipants,
  onToggleLock,
  onCloseRoom,
}: {
  roomCode: string;
  view: TeacherView | null;
  connection: ConnectionState;
  privacy: boolean;
  busy: BusyKey;
  onTogglePrivacy: () => void;
  onShowQr: () => void;
  onCopyInvite: () => void;
  onShowParticipants: () => void;
  onToggleLock: (locked: boolean) => void;
  onCloseRoom: () => void;
}) {
  const locked = view?.isLocked ?? false;
  const full = view ? view.participantCount >= view.maxParticipants : false;
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-surface/90 backdrop-blur-md">
      <div className="safe-px mx-auto flex w-full max-w-[1600px] flex-col gap-3 py-3 lg:px-8">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <Link to="/" className="rounded-sm" aria-label="TeachLoop トップへ">
            <LogoMark className="size-9" />
          </Link>

          <div className="flex items-baseline gap-2">
            <span className="text-xs font-bold text-muted">{hostCopy.roomCodeLabel}</span>
            <span className="tnum text-3xl leading-none font-extrabold tracking-[0.04em] text-ink sm:text-4xl">
              {formatRoomCode(roomCode)}
            </span>
          </div>

          {view ? (
            <span className={cn('rounded-full px-3 py-1.5 text-sm font-bold', PILL[view.status])}>
              {statusLabel[view.status]}
            </span>
          ) : null}
          {locked ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-help-soft px-3 py-1.5 text-sm font-bold text-help-ink">
              <Lock className="size-3.5" aria-hidden="true" />
              {hostCopy.lockedBadge}
            </span>
          ) : null}

          <div className="ml-auto flex items-center gap-2">
            <ConnectionDot state={connection} />
            <button
              type="button"
              onClick={onShowParticipants}
              className={cn(
                'tnum inline-flex h-10 items-center gap-1.5 rounded-sm px-3 text-[15px] font-extrabold ring-1 transition-colors ring-inset',
                full
                  ? 'bg-help-soft text-help-ink ring-help/40'
                  : 'text-ink ring-line-strong hover:bg-surface-2',
              )}
              aria-label={`参加者 ${view?.participantCount ?? 0}人（上限${view?.maxParticipants ?? 50}人）を表示`}
            >
              <Users className="size-4" aria-hidden="true" />
              <span aria-live="polite">
                {hostCopy.participants(view?.participantCount ?? 0, view?.maxParticipants ?? 50)}
              </span>
            </button>
            <Menu
              label={hostCopy.menu}
              trigger={<MoreHorizontal className="size-5" aria-hidden="true" />}
              items={[
                {
                  label: '部屋を閉じる',
                  tone: 'danger',
                  icon: <XCircle className="size-4" aria-hidden="true" />,
                  onSelect: onCloseRoom,
                },
              ]}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant={locked ? 'dark' : 'secondary'}
            icon={
              locked ? (
                <LockOpen className="size-4" aria-hidden="true" />
              ) : (
                <Lock className="size-4" aria-hidden="true" />
              )
            }
            onClick={() => onToggleLock(!locked)}
            loading={busy === 'host.set_lock'}
            disabled={!view || connection !== 'open'}
            aria-pressed={locked}
          >
            {locked ? hostCopy.unlock : hostCopy.lock}
          </Button>
          <Button size="sm" variant="secondary" onClick={onShowQr}>
            {hostCopy.showQr}
          </Button>
          <Button
            size="sm"
            variant="secondary"
            icon={<Copy className="size-4" aria-hidden="true" />}
            onClick={onCopyInvite}
          >
            {hostCopy.copyInvite}
          </Button>
          <Button
            size="sm"
            variant={privacy ? 'dark' : 'secondary'}
            onClick={onTogglePrivacy}
            aria-pressed={privacy}
            className="sm:ml-auto"
          >
            {privacy ? hostCopy.privacyOn : hostCopy.privacyOff}
          </Button>
        </div>
      </div>
    </header>
  );
}

function ConnectionDot({ state }: { state: ConnectionState }) {
  const label =
    state === 'open'
      ? hostCopy.connection.open
      : state === 'reconnecting'
        ? hostCopy.connection.reconnecting
        : hostCopy.connection.connecting;
  return (
    <span
      className="hidden items-center gap-1.5 text-xs font-bold text-muted md:inline-flex"
      role="status"
    >
      <span className="relative flex size-2.5">
        {state === 'open' ? (
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-ok opacity-40 motion-reduce:hidden" />
        ) : null}
        <span
          className={cn(
            'relative inline-flex size-2.5 rounded-full',
            state === 'open' ? 'bg-ok' : 'bg-help',
          )}
        />
      </span>
      {label}
    </span>
  );
}
