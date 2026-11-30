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
import { Popover } from '@/components/ui/Popover';
import { useMediaQuery, WIDE_QUERY } from '@/lib/useMediaQuery';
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
  inClass,
  demo,
  onEndDemo,
  onEnd,
  onReset,
}: {
  /** ANSWERING / MATCHED: one row; the room tools become icons (wide) or menu items. */
  inClass: boolean;
  demo: boolean;
  onEndDemo: () => void;
  onEnd: () => void;
  onReset: () => void;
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
  const wide = useMediaQuery(WIDE_QUERY);
  const offline = !view || connection !== 'open';
  // In class on phones and tablets the room tools live in the ⋯ menu (wide: icons).
  const toolsInMenu = inClass && !wide;
  const locked = view?.isLocked ?? false;
  const full = view ? view.participantCount >= view.maxParticipants : false;
  return (
    <header
      className={cn(
        'glass-bar top-0 z-20 border-b border-line/70 print:hidden',
        // In class on phones the class bar is the sticky part (progress, timer, calls).
        inClass ? 'lg:sticky' : 'sticky',
      )}
    >
      <div className="safe-px mx-auto flex w-full max-w-[1600px] flex-col gap-2.5 py-2.5 sm:gap-3 sm:py-3 lg:gap-2 lg:px-8 lg:py-2">
        <div className="flex items-center gap-x-2.5 gap-y-3 min-[360px]:gap-x-3 sm:flex-wrap sm:gap-x-4">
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

          {inClass ? (
            // The class bar shows the phase; only "entry closed" stays up here.
            locked ? (
              <span className="hidden items-center gap-1 rounded-full bg-surface-2 px-3 py-1.5 text-sm font-bold whitespace-nowrap text-ink-2 ring-1 ring-line sm:inline-flex">
                <Lock className="size-3.5" aria-hidden="true" />
                {hostCopy.lockedBadge}
              </span>
            ) : null
          ) : (
            <span className="hidden items-center gap-2 sm:flex">
              <StatusPills view={view} locked={locked} />
            </span>
          )}
          {/* Phones have no room for it; 部屋を閉じる in the ⋯ menu ends the demo there. */}
          {demo && inClass ? (
            <span className="hidden sm:contents">
              <DemoPill onEnd={onEndDemo} />
            </span>
          ) : null}

          <div className="ml-auto flex items-center gap-2">
            <ConnectionDot state={connection} />
            {inClass ? (
              wide ? (
                <RoomTools
                  locked={locked}
                  privacy={privacy}
                  soundOn={soundOn}
                  busy={busy}
                  offline={offline}
                  onToggleLock={onToggleLock}
                  onShowQr={onShowQr}
                  onCopyInvite={onCopyInvite}
                  onToggleSound={onToggleSound}
                  onTogglePrivacy={onTogglePrivacy}
                />
              ) : null
            ) : (
              <>
                <ThemeSwitch className="hidden size-10 sm:grid" />
                <LanguageSwitch compact className="hidden h-10 sm:inline-flex" />
              </>
            )}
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
                ...(toolsInMenu
                  ? [
                      {
                        label: hostCopy.showQr,
                        icon: <Glyph name="phoneQr" className="size-4" />,
                        onSelect: onShowQr,
                      },
                      {
                        label: hostCopy.copyInvite,
                        icon: <Copy className="size-4" aria-hidden="true" />,
                        onSelect: onCopyInvite,
                      },
                      {
                        label: locked ? hostCopy.unlock : hostCopy.lock,
                        icon: locked ? (
                          <LockOpen className="size-4" aria-hidden="true" />
                        ) : (
                          <Lock className="size-4" aria-hidden="true" />
                        ),
                        onSelect: () => {
                          if (!offline) onToggleLock(!locked);
                        },
                      },
                      {
                        label: soundOn ? hostCopy.sound.deviceOn : hostCopy.sound.deviceOff,
                        icon: <Glyph name={soundOn ? 'soundOn' : 'soundOff'} className="size-4" />,
                        onSelect: onToggleSound,
                      },
                      {
                        label: privacy ? hostCopy.privacyOn : hostCopy.privacyOff,
                        icon: <Glyph name={privacy ? 'eyeOff' : 'eye'} className="size-4" />,
                        onSelect: onTogglePrivacy,
                      },
                    ]
                  : []),
                ...(inClass
                  ? [
                      {
                        section: true,
                        label: hostCopy.classMenu.end,
                        icon: <Glyph name="flag" className="size-4" />,
                        onSelect: onEnd,
                      },
                      {
                        label: hostCopy.classMenu.reset,
                        icon: <Glyph name="reset" className="size-4" />,
                        onSelect: onReset,
                      },
                    ]
                  : []),
                {
                  section: true,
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
                  section: true,
                  label: hostCopy.misc.closeRoom,
                  tone: 'danger',
                  icon: <XCircle className="size-4" aria-hidden="true" />,
                  onSelect: onCloseRoom,
                },
              ]}
            />
          </div>
        </div>

        {/* 320px phones: the five icon buttons slim down a little so the status reads in full.
            In class this row folds into the first one (icons) or the ⋯ menu. */}
        {inClass ? null : (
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
        )}
      </div>
    </header>
  );
}

const ICON_BUTTON =
  'grid size-10 shrink-0 place-items-center rounded-sm text-ink-2 ring-1 ring-line-strong transition-colors ring-inset hover:bg-surface-2 hover:text-ink disabled:opacity-50';

/** In class, wide: the room tools as one quiet row of icons (names in tooltips). */
function RoomTools({
  locked,
  privacy,
  soundOn,
  busy,
  offline,
  onToggleLock,
  onShowQr,
  onCopyInvite,
  onToggleSound,
  onTogglePrivacy,
}: {
  locked: boolean;
  privacy: boolean;
  soundOn: boolean;
  busy: BusyKey;
  offline: boolean;
  onToggleLock: (locked: boolean) => void;
  onShowQr: () => void;
  onCopyInvite: () => void;
  onToggleSound: () => void;
  onTogglePrivacy: () => void;
}) {
  const lockLabel = locked ? hostCopy.unlock : hostCopy.lock;
  const soundLabel = soundOn ? hostCopy.sound.deviceOn : hostCopy.sound.deviceOff;
  const privacyLabel = privacy ? hostCopy.privacyOn : hostCopy.privacyOff;
  return (
    <div className="flex items-center gap-1.5">
      <button
        type="button"
        onClick={onShowQr}
        aria-label={hostCopy.showQr}
        title={hostCopy.showQr}
        className={ICON_BUTTON}
      >
        <Glyph name="phoneQr" className="size-5" />
      </button>
      <button
        type="button"
        onClick={onCopyInvite}
        aria-label={hostCopy.copyInvite}
        title={hostCopy.copyInvite}
        className={ICON_BUTTON}
      >
        <Copy className="size-4.5" aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={() => onToggleLock(!locked)}
        aria-pressed={locked}
        aria-label={lockLabel}
        title={lockLabel}
        disabled={offline || busy === 'host.set_lock'}
        className={cn(
          ICON_BUTTON,
          locked && 'bg-ink text-canvas ring-ink hover:bg-ink-2 hover:text-canvas',
        )}
      >
        {locked ? (
          <LockOpen className="size-4.5" aria-hidden="true" />
        ) : (
          <Lock className="size-4.5" aria-hidden="true" />
        )}
      </button>
      <button
        type="button"
        onClick={onToggleSound}
        aria-pressed={soundOn}
        aria-label={soundLabel}
        title={soundLabel}
        className={ICON_BUTTON}
      >
        <Glyph name={soundOn ? 'soundOn' : 'soundOff'} className="size-5" />
      </button>
      <button
        type="button"
        onClick={onTogglePrivacy}
        aria-pressed={privacy}
        aria-label={privacyLabel}
        title={privacyLabel}
        className={cn(
          ICON_BUTTON,
          privacy && 'bg-ink text-canvas ring-ink hover:bg-ink-2 hover:text-canvas',
        )}
      >
        <Glyph name={privacy ? 'eyeOff' : 'eye'} className="size-5" />
      </button>
    </div>
  );
}

/** In class, the demo banner folds into this pill (what it is + end the demo). */
function DemoPill({ onEnd }: { onEnd: () => void }) {
  const d = hostCopy.demo;
  return (
    <Popover
      label={d.banner}
      width={340}
      align="start"
      trigger={(props) => (
        <button
          type="button"
          {...props}
          className="inline-flex h-8 shrink-0 items-center justify-center gap-1 rounded-full bg-brand-soft px-2.5 text-xs font-extrabold text-brand-ink ring-1 ring-brand/20 transition-colors ring-inset hover:bg-brand-soft/70"
        >
          <Glyph name="sparkle" className="size-4" />
          <span>{d.pill}</span>
        </button>
      )}
    >
      {(close) => (
        <div className="px-1">
          <p className="flex items-center gap-1.5 text-sm font-extrabold text-brand-ink">
            <Glyph name="sparkle" className="size-4" />
            {d.banner}
          </p>
          <p className="mt-1.5 text-[13px] leading-relaxed text-ink-2">{d.bannerBody}</p>
          <Button
            size="sm"
            variant="secondary"
            className="mt-3 w-full"
            onClick={() => {
              close();
              onEnd();
            }}
          >
            {d.end}
          </Button>
        </div>
      )}
    </Popover>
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
