import {
  Copy,
  Languages,
  SunMoon,
  Lock,
  LockOpen,
  MoreHorizontal,
  Users,
  XCircle,
} from 'lucide-react';
import { Glyph } from '@/components/icons/Glyph';
import { Link } from 'react-router';
import { LogoMark } from '@/components/Logo';
import { Button } from '@/components/ui/Button';
import { Menu } from '@/components/ui/Menu';
import { cn } from '@/lib/cn';
import type { ConnectionState } from '@/lib/socket';
import type { Status, TeacherView } from '@/types/protocol';
import { hostCopy, statusGlyph, statusLabel, statusShort } from './copy';
import type { BusyKey } from './HostConsole';
import { formatRoomCode } from './logic';
import { commonCopy } from '@/lib/commonCopy';
import { LanguageSwitch } from '@/components/LanguageSwitch';
import { getLang, setLang } from '@/lib/i18n';
import { ThemeSwitch } from '@/components/ThemeSwitch';
import { setTheme, useTheme, type ThemeChoice } from '@/lib/theme';

const PILL: Record<Status, string> = {
  WAITING: 'bg-surface-3 text-ink-2',
  ANSWERING: 'bg-unsure-soft text-unsure-ink',
  MATCHED: 'bg-ok-soft text-ok-ink',
  ENDED: 'bg-danger-soft text-danger-ink',
};

const NEXT_THEME: Record<ThemeChoice, ThemeChoice> = {
  system: 'light',
  light: 'dark',
  dark: 'system',
};

export function HostHeader({
  roomCode,
  view,
  connection,
  privacy,
  busy,
  onTogglePrivacy,
  soundOn,
  onToggleSound,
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
  soundOn: boolean;
  onToggleSound: () => void;
  onShowQr: () => void;
  onCopyInvite: () => void;
  onShowParticipants: () => void;
  onToggleLock: (locked: boolean) => void;
  onCloseRoom: () => void;
}) {
  const theme = useTheme();
  const locked = view?.isLocked ?? false;
  const full = view ? view.participantCount >= view.maxParticipants : false;
  return (
    <header className="glass-bar sticky top-0 z-20 border-b border-line/70 print:hidden">
      <div className="safe-px mx-auto flex w-full max-w-[1600px] flex-col gap-2.5 py-2.5 sm:gap-3 sm:py-3 lg:gap-2 lg:px-8 lg:py-2">
        <div className="flex items-center gap-x-3 gap-y-3 sm:flex-wrap sm:gap-x-4">
          <Link
            to="/"
            className="shrink-0 rounded-sm transition-transform active:scale-95"
            aria-label={commonCopy.logoHome}
          >
            <LogoMark className="size-9" />
          </Link>

          <div className="flex items-baseline gap-2">
            <span className="hidden text-xs font-bold text-muted sm:inline">
              {hostCopy.roomCodeLabel}
            </span>
            <span
              className="tnum text-2xl leading-none font-extrabold tracking-[0.04em] whitespace-nowrap text-ink min-[360px]:text-[1.75rem] sm:text-4xl"
              aria-label={`${hostCopy.roomCodeLabel} ${roomCode}`}
            >
              {formatRoomCode(roomCode)}
            </span>
          </div>

          <span className="hidden items-center gap-2 sm:flex">
            <StatusPills view={view} locked={locked} />
          </span>

          <div className="ml-auto flex items-center gap-2">
            <ConnectionDot state={connection} />
            <ThemeSwitch className="hidden size-10 sm:grid" />
            <LanguageSwitch compact className="hidden h-10 sm:inline-flex" />
            <button
              type="button"
              onClick={onShowParticipants}
              className={cn(
                'tnum inline-flex h-10 items-center gap-1.5 rounded-sm px-2.5 text-[15px] font-extrabold whitespace-nowrap ring-1 transition-colors ring-inset sm:px-3',
                full
                  ? 'bg-help-soft text-help-ink ring-help/40'
                  : 'text-ink ring-line-strong hover:bg-surface-2',
              )}
              aria-label={hostCopy.misc.participantsAria(
                view?.participantCount ?? 0,
                view?.maxParticipants ?? 50,
              )}
            >
              <Users className="hidden size-4 min-[360px]:block" aria-hidden="true" />
              <span aria-live="polite">
                {hostCopy.participants(view?.participantCount ?? 0, view?.maxParticipants ?? 50)}
              </span>
            </button>
            <Menu
              label={hostCopy.menu}
              trigger={<MoreHorizontal className="size-5" aria-hidden="true" />}
              items={[
                {
                  // Phones: no room in the header, so the theme cycles from the menu.
                  label: commonCopy.theme.menu(commonCopy.theme.names[theme]),
                  icon: <SunMoon className="size-4" aria-hidden="true" />,
                  onSelect: () => setTheme(NEXT_THEME[theme]),
                },
                {
                  // Also here: on phones the header has no room for the language pill.
                  label: commonCopy.language.switchTo,
                  icon: <Languages className="size-4" aria-hidden="true" />,
                  onSelect: () => setLang(getLang() === 'ja' ? 'en' : 'ja'),
                },
                {
                  label: hostCopy.misc.closeRoom,
                  tone: 'danger',
                  icon: <XCircle className="size-4" aria-hidden="true" />,
                  onSelect: onCloseRoom,
                },
              ]}
            />
          </div>
        </div>

        {/* 320px phones: the five icon buttons slim down a little so the status reads in full. */}
        <div className="flex items-center gap-1.5 max-[359px]:gap-1 sm:flex-wrap sm:gap-2 max-[359px]:[&>button]:w-8">
          <span className="flex min-w-0 items-center gap-1.5 sm:hidden">
            <StatusPills view={view} locked={locked} compact />
          </span>
          <Button
            size="sm"
            variant={locked ? 'dark' : 'secondary'}
            aria-label={locked ? hostCopy.unlock : hostCopy.lock}
            title={locked ? hostCopy.unlock : hostCopy.lock}
            className="max-md:w-9 max-md:px-0 max-sm:ml-auto"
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
            <span className="hidden md:inline">{locked ? hostCopy.unlock : hostCopy.lock}</span>
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={onShowQr}
            icon={<Glyph name="phoneQr" className="size-4" />}
            aria-label={hostCopy.showQr}
            title={hostCopy.showQr}
            className="max-md:w-9 max-md:px-0"
          >
            <span className="hidden md:inline">{hostCopy.showQr}</span>
          </Button>
          <Button
            size="sm"
            variant="secondary"
            icon={<Copy className="size-4" aria-hidden="true" />}
            onClick={onCopyInvite}
            aria-label={hostCopy.copyInvite}
            title={hostCopy.copyInvite}
            className="max-md:w-9 max-md:px-0"
          >
            <span className="hidden md:inline">{hostCopy.copyInvite}</span>
          </Button>
          <button
            type="button"
            onClick={onToggleSound}
            aria-pressed={soundOn}
            aria-label={soundOn ? hostCopy.sound.deviceOn : hostCopy.sound.deviceOff}
            title={soundOn ? hostCopy.sound.deviceOn : hostCopy.sound.deviceOff}
            className="grid size-9 shrink-0 place-items-center rounded-sm text-ink-2 ring-1 ring-line-strong transition-colors ring-inset hover:bg-surface-2 md:ml-auto"
          >
            <Glyph name={soundOn ? 'soundOn' : 'soundOff'} className="size-5" />
          </button>
          <Button
            size="sm"
            variant={privacy ? 'dark' : 'secondary'}
            onClick={onTogglePrivacy}
            aria-pressed={privacy}
            silent
            icon={<Glyph name={privacy ? 'eyeOff' : 'eye'} className="size-4" />}
            aria-label={privacy ? hostCopy.privacyOn : hostCopy.privacyOff}
            title={privacy ? hostCopy.privacyOn : hostCopy.privacyOff}
            className="max-md:w-9 max-md:px-0"
          >
            <span className="hidden md:inline">
              {privacy ? hostCopy.privacyOn : hostCopy.privacyOff}
            </span>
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

/** Status (+ "locked") pills; `compact` uses the short labels for phones. */
function StatusPills({
  view,
  locked,
  compact,
}: {
  view: TeacherView | null;
  locked: boolean;
  compact?: boolean;
}) {
  return (
    <>
      {view ? (
        <span
          className={cn(
            'inline-flex items-center gap-1.5 rounded-full font-bold whitespace-nowrap',
            // Phones: the pill gives way to the action buttons (never slides under them).
            compact ? 'min-w-0 py-1 pr-2.5 pl-2 text-xs' : 'shrink-0 py-1.5 pr-3 pl-2.5 text-sm',
            PILL[view.status],
          )}
          title={compact ? statusLabel[view.status] : undefined}
        >
          <Glyph
            name={statusGlyph[view.status]}
            className={cn('shrink-0', compact ? 'size-3.5' : 'size-4')}
          />
          <span className="min-w-0 truncate">
            {compact ? statusShort[view.status] : statusLabel[view.status]}
          </span>
        </span>
      ) : null}
      {/* Phones show no badge: the lock button beside it turns dark when entry is closed. */}
      {locked && !compact ? (
        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-help-soft px-3 py-1.5 text-sm font-bold whitespace-nowrap text-help-ink">
          <Lock className="size-3.5" aria-hidden="true" />
          {hostCopy.lockedBadge}
        </span>
      ) : null}
    </>
  );
}
