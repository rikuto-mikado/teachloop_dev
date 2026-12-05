import { UserRound } from 'lucide-react';
import { Link } from 'react-router';
import { Glyph } from '@/components/icons/Glyph';
import { Logo, LogoMark } from '@/components/Logo';
import { ThemeSwitch } from '@/components/ThemeSwitch';
import { cn } from '@/lib/cn';
import { commonCopy } from '@/lib/commonCopy';
import { studentCopy } from './copy';

type Props = {
  roomCode: string;
  /** Student name with its suffix (e.g. 「はな さん」). */
  name: string;
  /** The question (or 待機中 / loading) — the same text the phone's top bar shows. */
  context: string;
  /** Show the 「問題」 label in front of `context` (not while waiting or loading). */
  isQuestion: boolean;
  soundOn: boolean;
  soundLocked: boolean;
  soundLabel: string;
  onToggleSound: () => void;
};

function DeviceControls({
  soundOn,
  soundLocked,
  soundLabel,
  onToggleSound,
  size = 'phone',
}: Pick<Props, 'soundOn' | 'soundLocked' | 'soundLabel' | 'onToggleSound'> & {
  size?: 'phone' | 'wide';
}) {
  // No language switch in the room: switching mid-lesson reflows every label (#20); the
  // home page has it, and a QR join already follows the device's language.
  return (
    <>
      <ThemeSwitch className={size === 'wide' ? 'size-9 lg:size-10' : 'size-8'} />
      <button
        type="button"
        onClick={onToggleSound}
        disabled={soundLocked}
        aria-pressed={soundOn}
        aria-label={soundLabel}
        title={soundLabel}
        className={cn(
          'grid shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-surface-2 hover:text-ink disabled:opacity-50',
          size === 'wide' ? 'size-9 lg:size-10' : 'size-9',
        )}
      >
        <Glyph name={soundOn ? 'soundOn' : 'soundOff'} className="size-5" />
      </button>
    </>
  );
}

/** Phones: the original compact row. Name and question live in the card's top strip. */
export function StudentPhoneHeader({ roomCode, ...controls }: Props) {
  return (
    <div className="flex items-center justify-between gap-2 px-1">
      {/* Narrow phones: the mark alone, so room code + theme + sound fit. */}
      <Link
        to="/"
        aria-label={commonCopy.logoHome}
        className="-m-1 rounded-md p-1 transition-transform active:scale-95"
      >
        <Logo size="sm" className="max-[399px]:hidden" />
        <LogoMark className="size-7 min-[400px]:hidden" />
      </Link>
      <span className="flex items-center gap-1.5">
        <span className="tnum text-xs font-bold whitespace-nowrap text-faint">
          {studentCopy.misc.room(roomCode)}
        </span>
        <DeviceControls {...controls} />
      </span>
    </div>
  );
}

/**
 * Tablets, Chromebooks and desktops: the same full-bleed glass bar as the teacher's console
 * (HostHeader), one calm row with everything a student needs to know at a glance — where
 * they are, who they are, and what the class is working on. Fixed height (`STUDENT_BAR`), so
 * the sticky columns below know where to stop.
 */
export function StudentWideHeader({ roomCode, name, context, isQuestion, ...controls }: Props) {
  const c = studentCopy.topBar;
  return (
    <header className="glass-bar sticky top-0 z-20 border-b border-line/70 print:hidden">
      <div className="safe-px mx-auto flex h-16 w-full max-w-[1600px] items-center gap-3 lg:gap-5 lg:px-8">
        <Link
          to="/"
          aria-label={commonCopy.logoHome}
          className="-m-1 shrink-0 rounded-md p-1 transition-transform active:scale-95"
        >
          <Logo />
        </Link>
        <span className="tnum shrink-0 rounded-full bg-surface-2 px-3 py-1 text-xs font-bold whitespace-nowrap text-muted ring-1 ring-line ring-inset lg:px-3.5 lg:text-sm">
          {studentCopy.misc.room(roomCode)}
        </span>

        <p
          className="flex min-w-0 flex-1 items-center justify-center gap-2.5"
          title={context}
          aria-live="polite"
        >
          {isQuestion ? (
            <span className="hidden shrink-0 text-xs font-bold text-faint lg:inline lg:text-sm">
              {c.question}
            </span>
          ) : null}
          <span className="min-w-0 truncate rounded-full bg-brand-soft px-3.5 py-1 text-sm font-extrabold text-brand-ink lg:px-4 lg:py-1.5 lg:text-base">
            {context}
          </span>
        </p>

        <span
          className="flex max-w-[14rem] min-w-0 shrink items-center gap-1.5 font-extrabold text-ink lg:max-w-[20rem] lg:gap-2 lg:text-lg"
          title={name}
        >
          <UserRound className="size-4 shrink-0 text-muted lg:size-5" aria-hidden="true" />
          <span className="truncate">{name}</span>
        </span>

        <span className="h-6 w-px shrink-0 bg-line lg:h-7" aria-hidden="true" />
        <span className="flex shrink-0 items-center gap-1.5 lg:gap-2">
          <DeviceControls {...controls} size="wide" />
        </span>
      </div>
    </header>
  );
}
