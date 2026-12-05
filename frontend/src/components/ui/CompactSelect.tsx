import { AnimatePresence, m, stagger, type Variants } from 'motion/react';
import { Check, ChevronDown } from 'lucide-react';
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
import { createPortal } from 'react-dom';
import { cn } from '@/lib/cn';
import { PHONE_QUERY, useMediaQuery } from '@/lib/useMediaQuery';
import { layoutRows, verticalNeighbour } from './selectLayout';

export interface SelectOption {
  value: string;
  label: string;
  /** A second line under the label (only shown on a full-width tile). */
  hint?: string;
}

const GAP = 6;
const MARGIN = 12;
const TILE_MIN = 56;

const panel: Variants = {
  closed: (above: boolean) => ({ opacity: 0, scale: 0.95, y: above ? 6 : -6 }),
  open: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: {
      type: 'spring',
      stiffness: 560,
      damping: 36,
      delayChildren: stagger(0.018, { startDelay: 0.02 }),
    },
  },
  exit: { opacity: 0, scale: 0.97, transition: { duration: 0.1 } },
};
const sheet: Variants = {
  closed: { y: '100%' },
  open: {
    y: 0,
    transition: {
      type: 'spring',
      stiffness: 420,
      damping: 38,
      delayChildren: stagger(0.022, { startDelay: 0.06 }),
    },
  },
  exit: { y: '100%', transition: { duration: 0.18, ease: [0.4, 0, 1, 1] } },
};
const tile: Variants = {
  closed: { opacity: 0, y: 4 },
  open: { opacity: 1, y: 0, transition: { duration: 0.16, ease: [0.22, 1, 0.36, 1] } },
};

/**
 * A compact picker in the app's own frosted glass (replaces a native `<select>`, whose OS
 * menu broke the look of the host's panels). Follows the WAI-ARIA select-only combobox:
 * focus stays on the trigger, the options are announced via `aria-activedescendant`.
 *
 * - Wide screens: a `.glass-strong` panel anchored under the trigger (flips above near the
 *   bottom edge, clamped to the viewport). Phones: a bottom sheet within thumb reach.
 * - Short numeric presets lay out as tiles (`columns`), optionally under one full-width
 *   lead tile (`lead`, e.g. "Auto" with its hint); the last row stretches to the edges.
 * - Keys: arrows (up / down by row), Home / End, Enter / Space choose, Esc closes, typing
 *   jumps to the option that starts with it (e.g. "4").
 * - Rendered through a portal marked `data-select-portal`, so a parent `Popover` or
 *   `Modal` never takes a tap or an Esc inside it for one of its own.
 */
export function CompactSelect({
  label,
  value,
  options,
  onChange,
  disabled,
  large,
  columns = 1,
  lead = false,
}: {
  label: string;
  value: string;
  options: readonly SelectOption[];
  onChange: (value: string) => void;
  disabled?: boolean;
  /** As the row's main control (taller, like the switches). */
  large?: boolean;
  /** Tiles per row (1: a plain list). */
  columns?: number;
  /** The first option takes a row of its own, full width (with its hint). */
  lead?: boolean;
}) {
  const [open, setOpen] = useState(false);
  // A picker that becomes disabled (the host went offline) closes, and stays closed.
  if (open && disabled) setOpen(false);
  const [active, setActive] = useState(0);
  // The active tile gets a ring only while the keyboard drives it (a pointer has hover).
  const [keyboard, setKeyboard] = useState(false);
  const [pos, setPos] = useState<{
    top: number;
    left: number;
    width: number;
    above: boolean;
  } | null>(null);
  const triggerRef = useRef<HTMLDivElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const typed = useRef({ text: '', at: 0 });
  const listId = useId();
  const optionId = (i: number) => `${listId}-o${i}`;
  const phone = useMediaQuery(PHONE_QUERY);
  const rows = useMemo(
    () => layoutRows(options.length, columns, lead),
    [options.length, columns, lead],
  );
  const selectedIndex = options.findIndex((o) => o.value === value);
  const current = options[selectedIndex];

  const show = useCallback(
    (start?: number, viaKeyboard = false) => {
      if (disabled || options.length === 0) return;
      setKeyboard(viaKeyboard);
      setActive(start ?? Math.max(0, selectedIndex));
      setOpen(true);
    },
    [disabled, options.length, selectedIndex],
  );
  const hide = useCallback((refocus: boolean) => {
    setOpen(false);
    if (refocus) triggerRef.current?.focus({ preventScroll: true });
  }, []);
  const choose = (index: number) => {
    const option = options[index];
    hide(true);
    if (option && option.value !== value) onChange(option.value);
  };

  const leadHint = lead && Boolean(options[0]?.hint);
  const place = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const r = trigger.getBoundingClientRect();
    const wanted = columns > 1 ? columns * TILE_MIN + (columns - 1) * GAP + 12 : 168;
    // A lead tile carries a hint line: room for it to read on one line ("2〜3人の…").
    const floor = leadHint ? 288 : 208;
    const width = Math.min(Math.max(r.width, wanted, floor), window.innerWidth - MARGIN * 2);
    const left = Math.min(Math.max(MARGIN, r.left), window.innerWidth - MARGIN - width);
    const height = panelRef.current?.offsetHeight ?? 160;
    const above =
      r.bottom + GAP + height > window.innerHeight - MARGIN && r.top - GAP - height >= MARGIN;
    setPos({ top: above ? r.top - GAP - height : r.bottom + GAP, left, width, above });
  }, [columns, leadHint]);

  useLayoutEffect(() => {
    if (open && !phone) place();
  }, [open, phone, place]);

  useEffect(() => {
    if (!open) return;
    const inside = (target: EventTarget | null) =>
      target instanceof Node &&
      (triggerRef.current?.contains(target) === true ||
        panelRef.current?.contains(target) === true);
    const onPointer = (e: PointerEvent) => {
      if (!inside(e.target)) hide(false);
    };
    const onScroll = (e: Event) => {
      if (!inside(e.target)) hide(false);
    };
    const onResize = () => {
      // The sheet is already where it belongs; an anchored panel would drift off its trigger.
      if (!phone) hide(false);
    };
    document.addEventListener('pointerdown', onPointer);
    window.addEventListener('scroll', onScroll, { capture: true, passive: true });
    window.addEventListener('resize', onResize);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      window.removeEventListener('scroll', onScroll, { capture: true });
      window.removeEventListener('resize', onResize);
    };
  }, [open, phone, hide]);

  /** Typing "4" (or "5", "a"…) moves to the next option whose label starts with it. */
  const typeahead = (key: string): number | null => {
    const now = Date.now();
    const text = (now - typed.current.at < 700 ? typed.current.text : '') + key.toLowerCase();
    typed.current = { text, at: now };
    const from = open ? active : Math.max(0, selectedIndex);
    const order = options.map((_, k) => (from + (text.length === 1 ? 1 : 0) + k) % options.length);
    const hit = order.find((k) => options[k]?.label.toLowerCase().startsWith(text));
    return hit ?? null;
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    const last = options.length - 1;
    let handled = true;
    if (!open) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) show(undefined, true);
      else if (e.key === 'Home') show(0, true);
      else if (e.key === 'End') show(last, true);
      else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const hit = typeahead(e.key);
        if (hit === null) handled = false;
        else show(hit, true);
      } else handled = false;
    } else {
      setKeyboard(true);
      switch (e.key) {
        case 'ArrowDown':
          setActive((i) => (e.altKey ? i : verticalNeighbour(rows, i, 1)));
          break;
        case 'ArrowUp':
          if (e.altKey) choose(active);
          else setActive((i) => verticalNeighbour(rows, i, -1));
          break;
        case 'ArrowRight':
          setActive((i) => Math.min(last, i + 1));
          break;
        case 'ArrowLeft':
          setActive((i) => Math.max(0, i - 1));
          break;
        case 'Home':
          setActive(0);
          break;
        case 'End':
          setActive(last);
          break;
        case 'Enter':
        case ' ':
          choose(active);
          break;
        case 'Escape':
          hide(true);
          break;
        case 'Tab':
          // Leave without changing anything; focus moves on as usual.
          hide(false);
          handled = false;
          break;
        default:
          if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
            const hit = typeahead(e.key);
            if (hit === null) handled = false;
            else setActive(hit);
          } else handled = false;
      }
    }
    if (handled) {
      e.preventDefault();
      // Keeps a parent Popover (which listens on the document) from closing on this Esc.
      e.stopPropagation();
    }
  };

  const list = (
    <div
      id={listId}
      role="listbox"
      aria-label={label}
      className={cn('flex flex-col', phone ? 'gap-2' : 'gap-1.5')}
    >
      {rows.map((row) => (
        <div key={row[0]} role="presentation" className={cn('flex', phone ? 'gap-2' : 'gap-1.5')}>
          {row.map((i) => {
            const option = options[i];
            if (!option) return null;
            const selected = i === selectedIndex;
            const wide = row.length === 1 && (lead || columns === 1);
            return (
              <m.div
                key={option.value}
                variants={tile}
                id={optionId(i)}
                role="option"
                aria-selected={selected}
                data-active={i === active || undefined}
                // Keep the focus (and the screen reader) on the trigger while tapping.
                onPointerDown={(e) => e.preventDefault()}
                onPointerMove={() => {
                  setKeyboard(false);
                  setActive(i);
                }}
                onClick={() => choose(i)}
                className={cn(
                  'relative flex min-w-0 flex-1 cursor-pointer items-center rounded-md font-extrabold select-none ring-inset',
                  'transition-[background-color,box-shadow,color,transform] duration-(--duration-fast) active:scale-[0.97]',
                  wide
                    ? 'justify-start gap-3 px-3.5 text-left'
                    : 'tnum justify-center px-2 text-center',
                  phone ? 'min-h-13 text-base' : 'min-h-11 text-sm',
                  option.hint && wide ? 'py-2' : '',
                  selected
                    ? 'bg-brand-soft text-brand-ink ring-1 ring-brand/30'
                    : 'bg-surface text-ink-2 shadow-soft ring-1 ring-line hover:bg-surface-2 hover:text-ink',
                  keyboard && i === active && 'ring-2 ring-brand',
                )}
              >
                {wide ? (
                  <>
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate">{option.label}</span>
                      {option.hint ? (
                        <span
                          className={cn(
                            'text-xs leading-snug font-bold',
                            selected ? 'text-brand-ink/80' : 'text-muted',
                          )}
                        >
                          {option.hint}
                        </span>
                      ) : null}
                    </span>
                    <Check
                      className={cn(
                        'size-4.5 shrink-0 transition-opacity',
                        selected ? 'opacity-100' : 'opacity-0',
                      )}
                      aria-hidden="true"
                    />
                  </>
                ) : (
                  <>
                    <span className="truncate">{option.label}</span>
                    {selected ? (
                      <span
                        className="absolute top-1 right-1 grid size-3.5 place-items-center rounded-full bg-brand text-white dark:text-canvas"
                        aria-hidden="true"
                      >
                        <Check className="size-2.5" strokeWidth={3.5} />
                      </span>
                    ) : null}
                  </>
                )}
              </m.div>
            );
          })}
        </div>
      ))}
    </div>
  );

  return (
    <>
      <div
        ref={triggerRef}
        role="combobox"
        tabIndex={disabled ? -1 : 0}
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={open ? optionId(active) : undefined}
        aria-disabled={disabled || undefined}
        onClick={() => (open ? hide(false) : show())}
        onKeyDown={onKeyDown}
        className={cn(
          'tnum inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-sm bg-surface font-extrabold whitespace-nowrap text-ink shadow-soft ring-1 ring-line-strong select-none ring-inset',
          'outline-none transition-[background-color,box-shadow,transform] duration-(--duration-base) ease-(--ease-out-soft) hover:bg-surface-2 focus-visible:ring-2 focus-visible:ring-brand active:scale-[0.97]',
          large ? 'h-9 pr-2 pl-3 text-sm' : 'h-6 pr-1.5 pl-2 text-xs',
          open && 'bg-surface-2 ring-brand/60',
          disabled && 'pointer-events-none opacity-60',
        )}
      >
        {/* Every label in one cell: the trigger is as wide as the longest, so changing
            the value never moves its neighbours (like a native select). */}
        <span className="grid">
          {options.map((o, i) => (
            <span
              key={o.value}
              aria-hidden={i !== selectedIndex || undefined}
              className={cn('col-start-1 row-start-1', i !== selectedIndex && 'invisible')}
            >
              {o.label}
            </span>
          ))}
          {current ? null : <span className="col-start-1 row-start-1">{value}</span>}
        </span>
        <ChevronDown
          className={cn(
            'shrink-0 text-muted transition-transform duration-(--duration-base) ease-(--ease-out-soft)',
            large ? 'size-4' : 'size-3.5',
            open && 'rotate-180 text-brand',
          )}
          aria-hidden="true"
        />
      </div>
      {createPortal(
        <AnimatePresence>
          {open ? (
            phone ? (
              <m.div
                key="sheet"
                data-select-portal=""
                ref={panelRef}
                className="fixed inset-0 z-60 flex flex-col justify-end print:hidden"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, transition: { duration: 0.18 } }}
              >
                <div
                  className="absolute inset-0 touch-none bg-scrim backdrop-blur-[2px]"
                  aria-hidden="true"
                  onClick={() => hide(true)}
                />
                <m.div
                  variants={sheet}
                  initial="closed"
                  animate="open"
                  exit="exit"
                  className="glass-strong relative overscroll-contain rounded-t-xl px-4 pt-2 pb-[max(1.25rem,env(safe-area-inset-bottom))]"
                >
                  <div
                    className="mx-auto mb-3 h-1 w-10 rounded-full bg-line-strong"
                    aria-hidden="true"
                  />
                  <p className="mb-3 px-0.5 text-sm font-extrabold text-ink" aria-hidden="true">
                    {label}
                  </p>
                  {list}
                </m.div>
              </m.div>
            ) : (
              <m.div
                key="panel"
                data-select-portal=""
                ref={panelRef}
                custom={pos?.above ?? false}
                variants={panel}
                initial="closed"
                animate="open"
                exit="exit"
                style={{ top: pos?.top ?? -9999, left: pos?.left ?? -9999, width: pos?.width }}
                className={cn(
                  'glass-strong fixed z-60 rounded-lg p-1.5 print:hidden',
                  pos?.above ? 'origin-bottom-left' : 'origin-top-left',
                )}
              >
                {list}
              </m.div>
            )
          ) : null}
        </AnimatePresence>,
        document.body,
      )}
    </>
  );
}
