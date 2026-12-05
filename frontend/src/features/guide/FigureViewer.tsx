import { Maximize2, Minus, Plus, ScanSearch } from 'lucide-react';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from 'react';
import { Modal } from '@/components/ui/Modal';
import { cn } from '@/lib/cn';
import { guideCopy } from './copy';
import {
  clampView,
  FIT,
  fitSize,
  MAX_SCALE,
  panBy,
  toggleZoom,
  zoomAt,
  ZOOM_STEP,
  type Size,
  type View,
} from './zoom';

/**
 * Full-screen viewer for a guide figure (a screenshot or a diagram): pinch, drag and
 * double-tap on touch screens; wheel, drag and double-click with a mouse; + − 0 and the
 * arrow keys from the keyboard. The picture is fitted first, so nothing is ever cut off.
 */
export function FigureViewer({
  open,
  onClose,
  label,
  title,
  ratio,
  legend,
  children,
}: {
  open: boolean;
  onClose: () => void;
  /** "図3", "Fig. 3". */
  label: string;
  title: string;
  /** Width / height of the content. */
  ratio: number;
  /** Shown under the picture (a screenshot's numbered callouts). */
  legend?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      size="full"
      title={
        <span className="flex min-w-0 items-baseline gap-2.5">
          <span className="tnum shrink-0 text-brand-ink">{label}</span>
          <span className="line-clamp-2 text-[15px] leading-snug font-bold text-ink-2">
            {title}
          </span>
        </span>
      }
      className="max-h-dvh bg-canvas pt-[env(safe-area-inset-top)] sm:max-h-dvh"
      bodyClassName="flex flex-col overflow-hidden p-0"
    >
      <ZoomPane ratio={ratio}>{children}</ZoomPane>
      {legend ? (
        <div className="max-h-[28dvh] shrink-0 overflow-y-auto border-t border-line bg-surface px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6">
          {legend}
        </div>
      ) : null}
    </Modal>
  );
}

interface Point {
  x: number;
  y: number;
}

const TAP_SLOP = 10;
const DOUBLE_TAP_MS = 300;
const KEY_PAN = 48;

function ZoomPane({ ratio, children }: { ratio: number; children: ReactNode }) {
  const v = guideCopy.viewer;
  const paneRef = useRef<HTMLDivElement>(null);
  const [viewer, setViewer] = useState<Size>({ w: 0, h: 0 });
  const [view, setViewState] = useState<View>(FIT);
  const [animate, setAnimate] = useState(false);
  const [touched, setTouched] = useState(false);
  // Gesture handlers read the latest values without re-binding on every frame.
  const live = useRef<{ view: View; viewer: Size; base: Size }>({
    view: FIT,
    viewer: { w: 0, h: 0 },
    base: { w: 0, h: 0 },
  });
  const pointers = useRef(new Map<number, Point>());
  const gesture = useRef<{ dist: number; mid: Point } | null>(null);
  const tap = useRef<{ start: Point; t: number; moved: boolean } | null>(null);
  const lastTap = useRef<{ at: Point; t: number } | null>(null);

  const base = fitSize(viewer, ratio);
  useLayoutEffect(() => {
    live.current.viewer = viewer;
    live.current.base = base;
  });

  const setView = useCallback((next: View, smooth = false) => {
    live.current.view = next;
    setAnimate(smooth);
    setViewState(next);
    if (next.scale > 1.01) setTouched(true);
  }, []);

  // Fit to the viewer, and keep the view valid when it is resized (rotation, keyboard).
  useLayoutEffect(() => {
    const el = paneRef.current;
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      const size = { w: r.width, h: r.height };
      live.current.viewer = size;
      setViewer(size);
      setView(clampView(live.current.view, size, fitSize(size, ratio)));
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ratio, setView]);

  const local = useCallback((e: { clientX: number; clientY: number }): Point => {
    const r = paneRef.current?.getBoundingClientRect();
    return { x: e.clientX - (r?.left ?? 0), y: e.clientY - (r?.top ?? 0) };
  }, []);

  const zoomTo = useCallback(
    (scale: number, at?: Point, smooth = false) => {
      const { view: cur, viewer: size, base: fitted } = live.current;
      const center = at ?? { x: size.w / 2, y: size.h / 2 };
      setView(zoomAt(cur, scale, center, size, fitted), smooth);
    },
    [setView],
  );

  // Wheel / trackpad pinch: needs a non-passive listener to keep the page from zooming.
  useEffect(() => {
    const el = paneRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const { view: cur } = live.current;
      const k = Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.002));
      zoomTo(cur.scale * k, local(e));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [local, zoomTo]);

  const twoFingers = () => {
    const [a, b] = [...pointers.current.values()];
    if (!a || !b) return null;
    return {
      dist: Math.hypot(a.x - b.x, a.y - b.y),
      mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
    };
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = local(e);
    pointers.current.set(e.pointerId, p);
    if (pointers.current.size === 1) {
      tap.current = { start: p, t: e.timeStamp, moved: false };
    } else {
      tap.current = null;
      gesture.current = twoFingers();
    }
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    const p = local(e);
    pointers.current.set(e.pointerId, p);
    const { view: cur, viewer: size, base: fitted } = live.current;
    if (tap.current && Math.hypot(p.x - tap.current.start.x, p.y - tap.current.start.y) > TAP_SLOP)
      tap.current.moved = true;
    if (pointers.current.size >= 2) {
      const now = twoFingers();
      const before = gesture.current;
      if (!now || !before || before.dist === 0) return;
      const zoomed = zoomAt(cur, cur.scale * (now.dist / before.dist), now.mid, size, fitted);
      setView(panBy(zoomed, now.mid.x - before.mid.x, now.mid.y - before.mid.y, size, fitted));
      gesture.current = now;
      return;
    }
    if (cur.scale > 1) setView(panBy(cur, p.x - prev.x, p.y - prev.y, size, fitted));
  };

  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    pointers.current.delete(e.pointerId);
    gesture.current = pointers.current.size >= 2 ? twoFingers() : null;
    const t = tap.current;
    tap.current = null;
    if (!t || t.moved || e.type === 'pointercancel') return;
    const at = local(e);
    const last = lastTap.current;
    if (
      last &&
      e.timeStamp - last.t < DOUBLE_TAP_MS &&
      Math.hypot(at.x - last.at.x, at.y - last.at.y) < 32
    ) {
      lastTap.current = null;
      const { view: cur, viewer: size, base: fitted } = live.current;
      setView(toggleZoom(cur, at, size, fitted), true);
    } else {
      lastTap.current = { at, t: e.timeStamp };
    }
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const { view: cur, viewer: size, base: fitted } = live.current;
    const pan: Record<string, [number, number]> = {
      ArrowLeft: [KEY_PAN, 0],
      ArrowRight: [-KEY_PAN, 0],
      ArrowUp: [0, KEY_PAN],
      ArrowDown: [0, -KEY_PAN],
    };
    const move = pan[e.key];
    if (move) setView(panBy(cur, move[0], move[1], size, fitted), true);
    else if (e.key === '+' || e.key === '=') zoomTo(cur.scale * ZOOM_STEP, undefined, true);
    else if (e.key === '-' || e.key === '_') zoomTo(cur.scale / ZOOM_STEP, undefined, true);
    else if (e.key === '0') setView(clampView(FIT, size, fitted), true);
    else return;
    e.preventDefault();
  };

  const ox = (viewer.w - base.w) / 2;
  const oy = (viewer.h - base.h) / 2;
  const style = {
    left: ox,
    top: oy,
    width: base.w,
    height: base.h,
    transform: `translate3d(${view.x}px, ${view.y}px, 0) scale(${view.scale})`,
    '--zoom': view.scale,
  } as CSSProperties;
  const zoomed = view.scale > 1.01;
  const percent = Math.round(view.scale * 100);

  return (
    <div className="relative min-h-0 flex-1">
      <div
        ref={paneRef}
        tabIndex={0}
        role="group"
        aria-label={v.paneAria}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onKeyDown={onKeyDown}
        className={cn(
          'absolute inset-0 touch-none overflow-hidden outline-none select-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-inset',
          zoomed ? 'cursor-grab active:cursor-grabbing' : 'cursor-zoom-in',
        )}
      >
        {/* Present before the first measurement too (screen readers, tests); shown once
            it can be placed. */}
        <div
          className={cn(
            'absolute origin-top-left will-change-transform',
            animate && 'transition-transform duration-(--duration-base) ease-(--ease-out-soft)',
            base.w === 0 && 'invisible',
          )}
          style={style}
        >
          {children}
        </div>
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-center gap-2 px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <p
          className={cn(
            'flex items-center gap-1.5 rounded-full bg-surface/90 px-3 py-1 text-xs font-bold text-muted shadow-soft ring-1 ring-line transition-opacity duration-(--duration-base)',
            touched && 'opacity-0',
          )}
          aria-hidden="true"
        >
          <ScanSearch className="size-3.5" />
          {v.hint}
        </p>
        <div className="glass-strong pointer-events-auto flex items-center gap-1 rounded-full p-1">
          <ViewerButton
            label={v.zoomOut}
            disabled={!zoomed}
            onClick={() => zoomTo(view.scale / ZOOM_STEP, undefined, true)}
          >
            <Minus className="size-4.5" aria-hidden="true" />
          </ViewerButton>
          <button
            type="button"
            onClick={() => setView(clampView(FIT, viewer, base), true)}
            aria-label={v.fit}
            title={v.fit}
            className="tnum h-11 min-w-16 rounded-full px-2 text-[13px] font-extrabold text-ink-2 transition-colors hover:bg-surface-2 hover:text-ink"
          >
            <span aria-live="polite">{percent}%</span>
          </button>
          <ViewerButton
            label={v.zoomIn}
            disabled={view.scale >= MAX_SCALE - 0.01}
            onClick={() => zoomTo(view.scale * ZOOM_STEP, undefined, true)}
          >
            <Plus className="size-4.5" aria-hidden="true" />
          </ViewerButton>
        </div>
      </div>
    </div>
  );
}

function ViewerButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className="grid size-11 place-items-center rounded-full text-ink-2 transition-colors hover:bg-surface-2 hover:text-ink disabled:text-faint disabled:hover:bg-transparent"
    >
      {children}
    </button>
  );
}

/**
 * The "expand" affordance laid over a figure: always visible on touch screens (there is no
 * hover), revealed on hover or focus with a mouse.
 */
export function ExpandBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'pointer-events-none grid size-7 place-items-center rounded-full bg-surface/90 text-ink-2 shadow-soft ring-1 ring-line transition-opacity duration-(--duration-fast) print:hidden',
        'pointer-fine:opacity-0 pointer-fine:group-hover:opacity-100 pointer-fine:group-focus-visible:opacity-100',
        className,
      )}
      aria-hidden="true"
    >
      <Maximize2 className="size-3.5" />
    </span>
  );
}
