import { AnimatePresence, m } from 'motion/react';
import { X } from 'lucide-react';
import { useEffect, useId, useRef, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '@/lib/cn';
import { commonCopy } from '@/lib/commonCopy';
import { PHONE_QUERY, useMediaQuery } from '@/lib/useMediaQuery';
import { useVisualViewport } from '@/lib/useVisualViewport';
import { OPEN_SELECT, SELECT_PORTAL } from './selectPortal';

const FOCUSABLE =
  'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'full';
  /** Full-bleed sheet on phones (< sm) synced to `window.visualViewport` for software keyboards. */
  mobileFullScreen?: boolean;
  initialFocus?: RefObject<HTMLElement | null>;
  hideTitle?: boolean;
  dismissible?: boolean;
  className?: string;
  /** Overrides for the scrollable body (e.g. a chat that manages its own scrolling). */
  bodyClassName?: string;
  panelRef?: RefObject<HTMLDivElement | null>;
}

const SIZES = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-3xl',
  full: 'max-w-none h-full rounded-none sm:rounded-none',
};

let openCount = 0;
/** Open modals, innermost last: only the topmost one reacts to Esc / Tab. */
const modalStack: symbol[] = [];

function useScrollLock(active: boolean): void {
  useEffect(() => {
    if (!active) return;
    openCount += 1;
    const { body } = document;
    const previous = body.style.overflow;
    body.style.overflow = 'hidden';
    return () => {
      openCount -= 1;
      if (openCount === 0) body.style.overflow = previous;
    };
  }, [active]);
}

/** Accessible modal: portal, focus trap, Esc to close, focus restore, scroll lock. */
export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = 'md',
  mobileFullScreen = false,
  initialFocus,
  hideTitle,
  dismissible = true,
  className,
  bodyClassName,
  panelRef: externalPanelRef,
}: ModalProps) {
  const titleId = useId();
  const descId = useId();
  const localPanelRef = useRef<HTMLDivElement | null>(null);
  const panelRef = externalPanelRef ?? localPanelRef;
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });
  useScrollLock(open);
  const isPhone = useMediaQuery(PHONE_QUERY);
  const viewport = useVisualViewport(open && mobileFullScreen && isPhone);

  useEffect(() => {
    if (!open) return;
    const token = Symbol('modal');
    modalStack.push(token);
    const isTop = () => modalStack[modalStack.length - 1] === token;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const panel = panelRef.current;
    const target = initialFocus?.current ?? panel?.querySelector<HTMLElement>(FOCUSABLE) ?? panel;
    target?.focus({ preventScroll: true });

    const onKeyDown = (event: KeyboardEvent) => {
      if (!isTop()) return;
      // An open picker (its trigger or its portal) closes itself on this Esc, not the dialog.
      if (
        event.key === 'Escape' &&
        event.target instanceof Element &&
        event.target.closest(`${OPEN_SELECT}, ${SELECT_PORTAL}`)
      )
        return;
      if (event.key === 'Escape' && dismissible) {
        event.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (event.key !== 'Tab' || !panelRef.current) return;
      const items = Array.from(panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
        (el) => el.offsetParent !== null || el === document.activeElement,
      );
      const first = items[0];
      const last = items[items.length - 1];
      if (!first || !last) {
        event.preventDefault();
        return;
      }
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown, true);
    return () => {
      document.removeEventListener('keydown', onKeyDown, true);
      modalStack.splice(modalStack.indexOf(token), 1);
      previouslyFocused?.focus({ preventScroll: true });
    };
  }, [open, dismissible, initialFocus, panelRef]);

  return createPortal(
    <AnimatePresence>
      {open ? (
        <m.div
          className={cn(
            'fixed inset-0 z-50 flex items-end justify-center sm:items-center',
            size === 'full' ? 'p-0' : mobileFullScreen ? 'p-0 sm:p-6' : 'p-3 sm:p-6',
          )}
          style={
            viewport
              ? {
                  top: `${viewport.offsetTop}px`,
                  height: `${viewport.height}px`,
                  bottom: 'auto',
                }
              : undefined
          }
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
        >
          <div
            className="absolute inset-0 bg-scrim backdrop-blur-[2px]"
            aria-hidden="true"
            onClick={dismissible ? onClose : undefined}
          />
          <m.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            aria-describedby={description ? descId : undefined}
            tabIndex={-1}
            className={cn(
              'glass-strong relative flex max-h-[calc(100dvh-1.5rem)] w-full flex-col overflow-hidden rounded-xl outline-none',
              SIZES[size],
              mobileFullScreen &&
                'h-full max-h-full rounded-none sm:h-auto sm:max-h-[calc(100dvh-1.5rem)] sm:rounded-xl',
              className,
            )}
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 420, damping: 34 }}
          >
            <div
              className={cn(
                'flex shrink-0 items-start gap-3',
                mobileFullScreen
                  ? 'px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-2 sm:px-6 sm:pt-5 sm:pb-0'
                  : 'px-5 pt-5 sm:px-6',
                hideTitle && 'sr-only',
              )}
            >
              <div className="min-w-0 flex-1">
                <h2 id={titleId} className="text-lg font-extrabold tracking-tight text-ink">
                  {title}
                </h2>
                {description ? (
                  <p
                    id={descId}
                    className="mt-1.5 text-[15px] leading-relaxed whitespace-pre-line text-muted"
                  >
                    {description}
                  </p>
                ) : null}
              </div>
              {dismissible ? (
                <button
                  type="button"
                  onClick={onClose}
                  className="-mt-1 -mr-2 grid size-10 shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-surface-2 hover:text-ink"
                  aria-label={commonCopy.close}
                >
                  <X className="size-5" aria-hidden="true" />
                </button>
              ) : null}
            </div>
            {children ? (
              <div
                className={cn('min-h-0 flex-1 overflow-y-auto px-5 py-4 sm:px-6', bodyClassName)}
              >
                {children}
              </div>
            ) : null}
            {footer ? (
              <div className="flex flex-col-reverse gap-2 border-t border-line/70 bg-surface-2/40 px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
                {footer}
              </div>
            ) : null}
          </m.div>
        </m.div>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}
