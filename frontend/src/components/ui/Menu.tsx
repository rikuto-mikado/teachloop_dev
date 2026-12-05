import { AnimatePresence, m, stagger, type Variants } from 'motion/react';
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

export interface MenuItem {
  label: string;
  icon?: ReactNode;
  onSelect: () => void;
  tone?: 'default' | 'danger';
  /** Starts a new section: a divider is drawn above it. */
  section?: boolean;
}

const GAP = 8;
const MARGIN = 12;

const panel: Variants = {
  closed: { opacity: 0, scale: 0.94, y: -6 },
  open: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: {
      type: 'spring',
      stiffness: 560,
      damping: 36,
      delayChildren: stagger(0.022, { startDelay: 0.03 }),
    },
  },
  exit: { opacity: 0, scale: 0.97, y: -4, transition: { duration: 0.12 } },
};
const row: Variants = {
  closed: { opacity: 0, x: 6 },
  open: { opacity: 1, x: 0, transition: { duration: 0.18, ease: [0.22, 1, 0.36, 1] } },
};

/**
 * Accessible dropdown menu (the header's ⋯). Rendered through a portal at the top of the
 * page, so it is never covered by sticky bars and its frosted glass blurs what is really
 * underneath (a backdrop-filter nested in the header's own glass could not). Opens from the
 * trigger's corner with a spring, items following one by one; sections are divided.
 * Esc / Tab / a click outside / scrolling close it; arrows, Home and End move the focus.
 */
export function Menu({
  trigger,
  label,
  items,
  triggerClassName,
}: {
  trigger: ReactNode;
  label: string;
  items: MenuItem[];
  /** Sizing to match the trigger's neighbours (default: a 40px square). */
  triggerClassName?: string;
}) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; right: number } | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const menuId = useId();
  const close = useCallback((refocus = false) => {
    setOpen(false);
    if (refocus) buttonRef.current?.focus();
  }, []);

  useLayoutEffect(() => {
    if (!open || !buttonRef.current) return;
    const r = buttonRef.current.getBoundingClientRect();
    setPos({ top: r.bottom + GAP, right: Math.max(MARGIN, window.innerWidth - r.right) });
  }, [open]);

  useEffect(() => {
    if (!open) return;
    panelRef.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
    const nodes = () =>
      Array.from(panelRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []);
    const onPointer = (e: PointerEvent) => {
      const target = e.target as Node;
      if (buttonRef.current?.contains(target) || panelRef.current?.contains(target)) return;
      close();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        close(true);
        return;
      }
      if (e.key === 'Tab') {
        close();
        return;
      }
      const list = nodes();
      const index = list.indexOf(document.activeElement as HTMLElement);
      let next: number | null = null;
      if (e.key === 'ArrowDown') next = (index + 1) % list.length;
      if (e.key === 'ArrowUp') next = (index - 1 + list.length) % list.length;
      if (e.key === 'Home') next = 0;
      if (e.key === 'End') next = list.length - 1;
      if (next === null) return;
      e.preventDefault();
      list[next]?.focus();
    };
    const onScroll = (e: Event) => {
      if (panelRef.current?.contains(e.target as Node)) return;
      close();
    };
    const onResize = () => close();
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    window.addEventListener('scroll', onScroll, { capture: true, passive: true });
    window.addEventListener('resize', onResize);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', onScroll, { capture: true });
      window.removeEventListener('resize', onResize);
    };
  }, [open, close]);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((v) => !v)}
        className={cn(
          'grid size-10 shrink-0 place-items-center rounded-sm text-ink-2 ring-1 ring-line-strong transition-[background-color,color,transform] duration-(--duration-base) ring-inset hover:bg-surface-2 hover:text-ink active:scale-95',
          open && 'bg-surface-2 text-ink',
          triggerClassName,
        )}
      >
        <span
          className={cn(
            'grid place-items-center transition-transform duration-(--duration-base) ease-(--ease-out-soft) motion-reduce:transition-none',
            open && 'rotate-90',
          )}
        >
          {trigger}
        </span>
      </button>
      {createPortal(
        <AnimatePresence>
          {open ? (
            <m.div
              ref={panelRef}
              id={menuId}
              role="menu"
              aria-label={label}
              variants={panel}
              initial="closed"
              animate="open"
              exit="exit"
              style={{
                top: pos?.top ?? -9999,
                right: pos?.right ?? MARGIN,
                maxHeight: pos ? `calc(100dvh - ${pos.top + MARGIN}px)` : undefined,
              }}
              className="glass-strong fixed z-50 w-[min(18.5rem,calc(100vw-1.5rem))] origin-top-right overflow-y-auto overscroll-contain rounded-lg p-1.5 print:hidden"
            >
              {items.map((item, i) => (
                <div key={item.label}>
                  {item.section && i > 0 ? (
                    <div role="separator" className="mx-2 my-1.5 h-px bg-line" />
                  ) : null}
                  <m.button
                    variants={row}
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      close(true);
                      item.onSelect();
                    }}
                    className={cn(
                      'flex min-h-11 w-full items-center gap-3 rounded-md px-2 py-1.5 text-left text-sm leading-snug font-bold transition-colors focus-visible:outline-none',
                      item.tone === 'danger'
                        ? 'text-danger hover:bg-danger-soft focus:bg-danger-soft'
                        : 'text-ink-2 hover:bg-surface-2 hover:text-ink focus:bg-surface-2 focus:text-ink',
                    )}
                  >
                    {item.icon ? (
                      <span
                        className={cn(
                          'grid size-8 shrink-0 place-items-center rounded-md',
                          item.tone === 'danger'
                            ? 'bg-danger-soft text-danger'
                            : 'bg-surface-2 text-ink-2 ring-1 ring-line ring-inset',
                        )}
                        aria-hidden="true"
                      >
                        {item.icon}
                      </span>
                    ) : null}
                    <span className="min-w-0 flex-1">{item.label}</span>
                  </m.button>
                </div>
              ))}
            </m.div>
          ) : null}
        </AnimatePresence>,
        document.body,
      )}
    </>
  );
}
