import { Link } from 'react-router';
import { Logo } from './Logo';
import { ThemeSwitch } from './ThemeSwitch';
import { commonCopy } from '@/lib/commonCopy';

/**
 * The calm full-bleed glass bar for pages outside a live room (join, not found, room closed,
 * removed, …), matching the frame of HostHeader / StudentWideHeader at every width. No
 * language switch (#20): the home page has it, and a QR join already follows the device.
 */
export function SiteHeader() {
  return (
    <header className="glass-bar sticky top-0 z-20 border-b border-line/70 print:hidden">
      <div className="safe-px mx-auto flex h-14 w-full max-w-[1600px] items-center justify-between gap-3 md:h-16 lg:px-8">
        <Link
          to="/"
          aria-label={commonCopy.logoHome}
          className="-m-1 shrink-0 rounded-md p-1 transition-transform active:scale-95"
        >
          <Logo />
        </Link>
        <ThemeSwitch className="size-8 sm:size-9 lg:size-10" />
      </div>
    </header>
  );
}
