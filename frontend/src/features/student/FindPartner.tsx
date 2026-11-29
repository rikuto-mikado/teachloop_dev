import { AnimatePresence, m } from 'motion/react';
import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '@/lib/cn';
import { groupMark, MARK_CLASSES } from '@/lib/groupMark';
import type { Partner } from '@/types/protocol';
import { studentCopy } from './copy';

/**
 * Full-screen group mark ("hold your phone up"): the group's color fills the screen with
 * a huge letter, so partners find each other across the classroom in seconds.
 * Opens automatically when groups are announced, and on demand from the match view.
 */
export function FindPartner({
  open,
  onClose,
  groupNo,
  partners,
}: {
  open: boolean;
  onClose: () => void;
  groupNo: number;
  partners: Partner[];
}) {
  const c = studentCopy.find;
  const mark = groupMark(groupNo);
  const tone = MARK_CLASSES[mark.color];
  const titleId = useId();
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    closeRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current();
      // The only control is the close button: keep focus there.
      if (e.key === 'Tab') {
        e.preventDefault();
        closeRef.current?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
      previous?.focus({ preventScroll: true });
    };
  }, [open]);

  return createPortal(
    <AnimatePresence>
      {open ? (
        <m.div
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          className={cn(
            'fixed inset-0 z-50 flex flex-col items-center justify-between overflow-y-auto text-center',
            'safe-px pt-[max(2rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]',
            tone.bg,
            tone.text,
          )}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
        >
          <p id={titleId} className="text-xl font-extrabold opacity-95 sm:text-2xl">
            {c.title(mark.label)}
          </p>

          <m.div
            className="flex flex-1 flex-col items-center justify-center py-4"
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 260, damping: 18, delay: 0.05 }}
          >
            <span
              className="leading-none font-black tracking-tight drop-shadow-[0_6px_24px_rgb(0_0_0/0.18)]"
              style={{ fontSize: 'min(52vmin, 22rem)' }}
              aria-hidden="true"
            >
              {mark.letter}
            </span>
            <span className="mt-2 text-2xl font-extrabold">
              {studentCopy.match.group} <span className="tnum">{groupNo}</span>
            </span>
          </m.div>

          <div className="flex w-full max-w-md flex-col items-center gap-4">
            <p className="text-lg leading-snug font-extrabold text-balance">{c.body}</p>
            {partners.length > 0 ? (
              <div className="w-full">
                <p className="text-sm font-bold opacity-85">{c.partnersLabel}</p>
                <ul className="mt-2 flex flex-wrap justify-center gap-2">
                  {partners.map((p, i) => (
                    <li
                      key={`${p.name}-${i}`}
                      className="max-w-full truncate rounded-full bg-white/20 px-4 py-1.5 text-base font-extrabold ring-1 ring-white/40 ring-inset"
                    >
                      {p.name}
                      {studentCopy.match.nameSuffix}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            <button
              ref={closeRef}
              type="button"
              onClick={onClose}
              className={cn(
                'mt-2 h-14 w-full rounded-lg bg-white text-lg font-extrabold shadow-pop transition-transform active:scale-[0.98]',
                tone.onWhite,
              )}
            >
              {c.close}
            </button>
          </div>
        </m.div>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}
