import { Copy, Lock, LockOpen, MoreHorizontal, Users, XCircle } from 'lucide-react';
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
import { ThemeSwitch } from '@/components/ThemeSwitch';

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
  const wide = useMediaQuery(WIDE_QUERY);
  const offline = !view || connection !== 'open';
  // In class on phones and tablets the room tools live in the ⋯ menu (wide: icons).
  const toolsInMenu = inClass && !wide;
  const locked = view?.isLocked ?? false;
  const full = view ? view.participantCount >= view.maxParticipants : false;
  // The 30-bot demo: closing the room *is* ending the demo, so say so.
  const closeLabel = demo ? hostCopy.demo.end : hostCopy.misc.closeRoom;
  return (
    <header
      className={cn(
        'glass-bar top-0 z-20 border-b border-line/70 print:hidden',
        // In class on phones and tablets nothing sticks at the top: the groups get the whole
        // screen and the actions wait in the bottom dock.
        inClass ? 'lg:sticky' : 'sticky',
      )}
    >
      <div className="safe-px mx-auto flex w-full max-w-[1600px] flex-col gap-2.5 py-2.5 sm:gap-3 sm:py-3 lg:gap-2 lg:px-8 lg:py-2">
        <div className="flex items-center gap-x-2 gap-y-3 min-[360px]:gap-x-2.5 sm:flex-wrap sm:gap-x-4">
          <Link
            to="/"
            className="shrink-0 rounded-sm transition-transform active:scale-95"
            aria-label={commonCopy.logoHome}
          >
            <LogoMark className="size-8 sm:size-9" />
          </Link>

          <div className="flex items-baseline gap-2">
            <span className="hidden text-xs font-bold text-muted sm:inline">
              {hostCopy.roomCodeLabel}
            </span>
            <span
              className="tnum text-xl leading-none font-extrabold tracking-[0.04em] whitespace-nowrap text-ink min-[400px]:text-2xl sm:text-4xl"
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
          {/* Phones have no room for it; デモを終了 in the ⋯ menu ends the demo there. */}
          {demo && inClass ? (
            <span className="hidden sm:contents">
              <DemoPill onEnd={onEndDemo} />
            </span>
          ) : null}

          <div className="ml-auto flex items-center gap-1 min-[360px]:gap-1.5 sm:gap-2">
            <ConnectionDot state={connection} />
            {inClass && wide ? (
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
            ) : null}
            {/* No language switch here (#20): switching mid-lesson reflows every label in
                the console. The home page has it. */}
            <ThemeSwitch className="size-8 sm:size-9 lg:size-10" />
            <button
              type="button"
              onClick={onShowParticipants}
              className={cn(
                'tnum inline-flex h-8 items-center gap-1.5 rounded-sm px-2 text-xs font-extrabold whitespace-nowrap ring-1 transition-colors ring-inset min-[360px]:text-[13px] sm:h-9 sm:px-3 sm:text-[15px] lg:h-10',
                full
                  ? 'bg-help-soft text-help-ink ring-help/40'
                  : 'text-ink ring-line-strong hover:bg-surface-2',
              )}
              aria-label={hostCopy.misc.participantsAria(
                view?.participantCount ?? 0,
                view?.maxParticipants ?? 50,
              )}
            >
              <Users className="hidden size-4 min-[420px]:block" aria-hidden="true" />
              {/* 320px phones: the count alone (the limit is in the label, and a full room
                  still turns orange); one of the two spans is always display:none. */}
              <span aria-live="polite">
                <span className="max-[359px]:hidden">
                  {hostCopy.participants(view?.participantCount ?? 0, view?.maxParticipants ?? 50)}
                </span>
                <span className="hidden max-[359px]:inline">
                  {hostCopy.participantsShort(view?.participantCount ?? 0)}
                </span>
              </span>
            </button>
            {inClass ? (
              <Menu
                label={hostCopy.menu}
                triggerClassName="size-8 sm:size-9 lg:size-10"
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
                          icon: (
                            <Glyph name={soundOn ? 'soundOn' : 'soundOff'} className="size-4" />
                          ),
                          onSelect: onToggleSound,
                        },
                        {
                          label: privacy ? hostCopy.privacyOn : hostCopy.privacyOff,
                          icon: <Glyph name={privacy ? 'eyeOff' : 'eye'} className="size-4" />,
                          onSelect: onTogglePrivacy,
                        },
                      ]
                    : []),
                  {
                    section: toolsInMenu,
                    label: hostCopy.classMenu.end,
                    icon: <Glyph name="flag" className="size-4" />,
                    onSelect: onEnd,
                  },
                  {
                    label: hostCopy.classMenu.reset,
                    icon: <Glyph name="reset" className="size-4" />,
                    onSelect: onReset,
                  },
                  {
                    section: true,
                    label: closeLabel,
                    tone: 'danger',
                    icon: <XCircle className="size-4" aria-hidden="true" />,
                    onSelect: onCloseRoom,
                  },
                ]}
              />
            ) : (
              <>
                <span className="mx-0.5 h-5 w-px shrink-0 bg-line" aria-hidden="true" />
                <button
                  type="button"
                  onClick={onCloseRoom}
                  aria-label={closeLabel}
                  title={closeLabel}
                  className="inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-sm bg-danger-soft/75 px-2 text-xs font-extrabold whitespace-nowrap text-danger-ink ring-1 ring-danger/20 transition-colors ring-inset hover:bg-danger-soft hover:ring-danger/35 active:scale-[0.98] max-md:w-8 max-md:px-0 sm:h-9 sm:max-md:w-9 md:px-3 md:text-sm lg:h-10"
                >
                  <XCircle className="size-4 shrink-0" aria-hidden="true" />
                  <span className="hidden md:inline">{closeLabel}</span>
                </button>
              </>
            )}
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
  const open = state === 'open';
  const label = open
    ? hostCopy.connection.open
    : state === 'reconnecting'
      ? hostCopy.connection.reconnecting
      : hostCopy.connection.connecting;
  return (
    <span
      className="hidden items-center gap-1.5 text-xs font-bold text-muted md:inline-flex"
      role="status"
    >
      <span className="relative grid size-2.5 place-items-center" aria-hidden="true">
        {open ? (
          // Reduced motion: no ripple at all, just the steady dot.
          <span className="absolute inset-0 animate-conn-ripple rounded-full bg-ok will-change-transform motion-reduce:hidden" />
        ) : (
          // A faint fixed halo keeps the breathing dot findable at its smallest.
          <span className="absolute -inset-0.5 rounded-full bg-help/20" />
        )}
        <span
          className={cn(
            'relative size-2.5 rounded-full',
            open ? 'bg-ok' : 'animate-conn-breathe bg-help motion-reduce:animate-none',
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
