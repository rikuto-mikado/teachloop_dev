import { AnimatePresence, m } from 'motion/react';
import { WifiOff } from 'lucide-react';
import type { ConnectionState } from '@/lib/socket';
import { Spinner } from './ui/Spinner';
import { commonCopy } from '@/lib/commonCopy';

/** Unobtrusive top banner while the socket is reconnecting (CLAUDE.md §7.5). */
export function ConnectionBanner({ state, hasData }: { state: ConnectionState; hasData: boolean }) {
  const show = state === 'reconnecting' || (state === 'connecting' && hasData);
  return (
    <AnimatePresence>
      {show ? (
        <m.div
          role="status"
          aria-live="polite"
          initial={{ y: -48, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -48, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 400, damping: 34 }}
          className="safe-pt pointer-events-none fixed inset-x-0 top-0 z-40 flex justify-center print:hidden"
        >
          <div className="mt-2 flex items-center gap-2 rounded-full bg-ink px-4 py-2 text-sm font-bold text-canvas shadow-pop">
            <WifiOff className="size-4" aria-hidden="true" />
            {commonCopy.reconnecting}
            <Spinner />
          </div>
        </m.div>
      ) : null}
    </AnimatePresence>
  );
}
