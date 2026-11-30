import { AnimatePresence, m } from 'motion/react';
import { CircleAlert, CircleCheck, Info } from 'lucide-react';
import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '@/lib/cn';
import { Button } from './Button';
import {
  FeedbackContext,
  type ConfirmOptions,
  type FeedbackApi,
  type ToastTone,
} from './feedback-context';
import { Modal } from './Modal';
import { commonCopy } from '@/lib/commonCopy';

interface ToastItem {
  id: number;
  message: string;
  tone: ToastTone;
}

interface ConfirmState extends ConfirmOptions {
  resolve: (ok: boolean) => void;
}

const TOAST_ICON = {
  success: <CircleCheck className="size-5 shrink-0 text-ok" aria-hidden="true" />,
  error: <CircleAlert className="size-5 shrink-0 text-danger" aria-hidden="true" />,
  info: <Info className="size-5 shrink-0 text-brand" aria-hidden="true" />,
};

/** Styled replacements for window.confirm / alert (CLAUDE.md §5.5, §8.3). */
export function FeedbackProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [confirmState, setConfirmState] = useState<ConfirmState | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const seq = useRef(0);
  const cancelRef = useRef<HTMLButtonElement | null>(null);

  const toast = useCallback((message: string, tone: ToastTone = 'info') => {
    seq.current += 1;
    const id = seq.current;
    setToasts((prev) =>
      [...prev.filter((t) => t.message !== message), { id, message, tone }].slice(-3),
    );
    window.setTimeout(
      () => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      },
      tone === 'error' ? 5200 : 2800,
    );
  }, []);

  const confirm = useCallback((options: ConfirmOptions) => {
    return new Promise<boolean>((resolve) => {
      setConfirmState({ ...options, resolve });
      setConfirmOpen(true);
    });
  }, []);

  const settle = (ok: boolean) => {
    confirmState?.resolve(ok);
    setConfirmOpen(false);
  };

  const api = useMemo<FeedbackApi>(() => ({ confirm, toast }), [confirm, toast]);

  return (
    <FeedbackContext.Provider value={api}>
      {children}
      <Modal
        open={confirmOpen}
        onClose={() => settle(false)}
        title={confirmState?.title ?? ''}
        description={confirmState?.description}
        size="sm"
        initialFocus={cancelRef}
        footer={
          <>
            <Button ref={cancelRef} variant="secondary" onClick={() => settle(false)}>
              {confirmState?.cancelLabel ?? commonCopy.cancel}
            </Button>
            <Button
              variant={confirmState?.tone === 'danger' ? 'danger' : 'primary'}
              onClick={() => settle(true)}
            >
              {confirmState?.confirmLabel ?? 'OK'}
            </Button>
          </>
        }
      />
      {createPortal(
        <div
          className="safe-px safe-pb pointer-events-none fixed inset-x-0 bottom-(--dock-h) z-[60] flex flex-col items-center gap-2 print:hidden"
          aria-live="polite"
          aria-atomic="false"
        >
          <AnimatePresence initial={false}>
            {toasts.map((t) => (
              <m.div
                key={t.id}
                layout
                role={t.tone === 'error' ? 'alert' : 'status'}
                initial={{ opacity: 0, y: 16, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.96 }}
                transition={{ type: 'spring', stiffness: 500, damping: 36 }}
                className={cn(
                  'glass-strong pointer-events-auto flex max-w-[min(92vw,30rem)] items-start gap-2.5 rounded-lg px-4 py-3 text-[15px] font-semibold text-ink',
                )}
              >
                {TOAST_ICON[t.tone]}
                <span className="leading-snug">{t.message}</span>
              </m.div>
            ))}
          </AnimatePresence>
        </div>,
        document.body,
      )}
    </FeedbackContext.Provider>
  );
}
