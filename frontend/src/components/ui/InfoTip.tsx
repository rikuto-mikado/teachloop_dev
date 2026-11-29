import { AnimatePresence, m } from 'motion/react';
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Glyph } from '@/components/icons/Glyph';
import { cn } from '@/lib/cn';

const GAP = 8;
const MARGIN = 12;
const WIDTH = 300;

/**
 * A small ⓘ button that opens a floating explanation next to it. The bubble is laid over
 * the page (portal + fixed position), so opening it never moves anything else. Opens on
 * click / Enter, closes on a second click, Esc, a click elsewhere, scroll or resize.
 */
export function InfoTip({ label, children }: { label: string; children: string }) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number; above: boolean } | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const bubbleRef = useRef<HTMLDivElement | null>(null);
  const id = useId();

  const place = useCallback(() => {
    const button = buttonRef.current;
    if (!button) return;
    const r = button.getBoundingClientRect();
    const width = Math.min(WIDTH, window.innerWidth - MARGIN * 2);
    const height = bubbleRef.current?.offsetHeight ?? 120;
    const left = Math.min(
      Math.max(MARGIN, r.left + r.width / 2 - width / 2),
      window.innerWidth - MARGIN - width,
    );
    // Below by default; above when there is no room underneath.
    const above = r.bottom + GAP + height > window.innerHeight - MARGIN && r.top > height + GAP;
    setPos({ top: above ? r.top - GAP - height : r.bottom + GAP, left, above });
  }, []);

  useLayoutEffect(() => {
    if (open) place();
  }, [open, place]);

  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    const onPointer = (e: PointerEvent) => {
      const target = e.target as Node;
      if (buttonRef.current?.contains(target) || bubbleRef.current?.contains(target)) return;
      setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointer);
    window.addEventListener('resize', close);
    window.addEventListener('scroll', close, { capture: true, passive: true });
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointer);
      window.removeEventListener('resize', close);
      window.removeEventListener('scroll', close, { capture: true });
    };
  }, [open]);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        aria-label={label}
        className={cn(
          'grid size-7 shrink-0 place-items-center rounded-full transition-colors',
          open ? 'bg-brand-soft text-brand' : 'text-faint hover:bg-surface-2 hover:text-ink-2',
        )}
      >
        <Glyph name="info" className="size-4" />
      </button>
      {createPortal(
        <AnimatePresence>
          {open ? (
            <m.div
              ref={bubbleRef}
              id={id}
              role="note"
              initial={{ opacity: 0, y: pos?.above ? 4 : -4, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
              style={{
                top: pos?.top ?? -9999,
                left: pos?.left ?? -9999,
                width: `min(${WIDTH}px, calc(100vw - ${MARGIN * 2}px))`,
              }}
              className="fixed z-50 rounded-lg bg-ink px-3.5 py-3 text-[13px] leading-relaxed font-medium text-canvas shadow-pop"
            >
              {children}
            </m.div>
          ) : null}
        </AnimatePresence>,
        document.body,
      )}
    </>
  );
}
