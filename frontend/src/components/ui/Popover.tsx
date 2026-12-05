import { AnimatePresence, m } from 'motion/react';
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { cn } from '@/lib/cn';
import { SELECT_PORTAL } from './selectPortal';

const GAP = 8;
const MARGIN = 12;

/**
 * A floating panel anchored to its trigger (portal + fixed position): opening it never
 * moves the layout. Holds interactive content (switches, selects, lists). Closes on Esc
 * (focus returns to the trigger), a click outside, resize or page scroll. A `CompactSelect`
 * picker opened from inside it lives in its own portal: taps, scrolling and the Esc that
 * closes the picker all count as inside, so the panel stays open underneath.
 */
export function Popover({
  trigger,
  label,
  children,
  width = 320,
  align = 'end',
  className,
}: {
  /** Renders the trigger button; spread `props` onto it. */
  trigger: (props: {
    ref: (node: HTMLButtonElement | null) => void;
    onClick: () => void;
    'aria-expanded': boolean;
    'aria-controls': string | undefined;
    'aria-haspopup': 'dialog';
  }) => ReactNode;
  /** Accessible name of the panel. */
  label: string;
  children: ReactNode | ((close: () => void) => ReactNode);
  width?: number;
  /** Which edge of the trigger the panel lines up with. */
  align?: 'start' | 'end';
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number; above: boolean } | null>(null);
  // The trigger element, kept in state (a callback ref) so it can be read in effects.
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const id = useId();
  const close = useCallback(() => setOpen(false), []);

  const place = useCallback(() => {
    const button = anchor;
    if (!button) return;
    const r = button.getBoundingClientRect();
    const w = Math.min(width, window.innerWidth - MARGIN * 2);
    const h = panelRef.current?.offsetHeight ?? 200;
    const wanted = align === 'end' ? r.right - w : r.left;
    const left = Math.min(Math.max(MARGIN, wanted), window.innerWidth - MARGIN - w);
    const above = r.bottom + GAP + h > window.innerHeight - MARGIN && r.top > h + GAP;
    setPos({ top: above ? r.top - GAP - h : r.bottom + GAP, left, above });
  }, [align, width, anchor]);

  useLayoutEffect(() => {
    if (open) place();
  }, [open, place]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      // Already handled (an open picker inside closed itself on this Esc).
      if (e.defaultPrevented) return;
      if (e.key === 'Escape') {
        setOpen(false);
        anchor?.focus();
      }
    };
    const onPointer = (e: PointerEvent) => {
      const target = e.target as Node;
      if (anchor?.contains(target) || panelRef.current?.contains(target)) return;
      // Our own pickers and dialogs render outside: only close on real outsides.
      if (
        target instanceof Element &&
        target.closest(`[role="dialog"][aria-modal="true"], ${SELECT_PORTAL}`)
      )
        return;
      setOpen(false);
    };
    const onScroll = (e: Event) => {
      // Scrolling inside the panel (a long name list) or its picker must not close it.
      const target = e.target;
      if (panelRef.current?.contains(target as Node)) return;
      if (target instanceof Element && target.closest(SELECT_PORTAL)) return;
      setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointer);
    window.addEventListener('resize', close);
    window.addEventListener('scroll', onScroll, { capture: true, passive: true });
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointer);
      window.removeEventListener('resize', close);
      window.removeEventListener('scroll', onScroll, { capture: true });
    };
  }, [open, close, anchor]);

  return (
    <>
      {trigger({
        ref: setAnchor,
        onClick: () => setOpen((o) => !o),
        'aria-expanded': open,
        'aria-controls': open ? id : undefined,
        'aria-haspopup': 'dialog',
      })}
      {createPortal(
        <AnimatePresence>
          {open ? (
            <m.div
              ref={panelRef}
              id={id}
              role="dialog"
              aria-label={label}
              initial={{ opacity: 0, y: pos?.above ? 4 : -4, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
              style={{
                top: pos?.top ?? -9999,
                left: pos?.left ?? -9999,
                width: `min(${width}px, calc(100vw - ${MARGIN * 2}px))`,
              }}
              className={cn('glass-strong fixed z-50 rounded-xl p-3', className)}
            >
              {typeof children === 'function' ? children(close) : children}
            </m.div>
          ) : null}
        </AnimatePresence>,
        document.body,
      )}
    </>
  );
}
