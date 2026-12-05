import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router';

/**
 * Printing (or "Save as PDF") from the browser: always the light theme on white paper, and
 * every picture loaded — lazy images below the fold would otherwise print as blanks.
 * Returns whether a print is under way, so figures switch to eager loading.
 */
export function usePrintMode(): boolean {
  const [printing, setPrinting] = useState(false);
  useEffect(() => {
    const root = document.documentElement;
    let saved: string | null = null;
    const before = () => {
      saved = root.getAttribute('data-theme');
      root.setAttribute('data-theme', 'light');
      setPrinting(true);
    };
    const after = () => {
      if (saved === null) root.removeAttribute('data-theme');
      else root.setAttribute('data-theme', saved);
      setPrinting(false);
    };
    window.addEventListener('beforeprint', before);
    window.addEventListener('afterprint', after);
    return () => {
      window.removeEventListener('beforeprint', before);
      window.removeEventListener('afterprint', after);
    };
  }, []);
  return printing;
}

/** Scrolled less than this from the top, the header always shows. */
const REVEAL_TOP = 96;
/** Ignore jitter: a direction counts once the page has moved this far. */
const SCROLL_SLOP = 8;

/**
 * Phones and tablets read with the header tucked away: it slides up while scrolling down
 * and comes back on the first scroll up (or at the top), so only the slim contents bar stays.
 * `settle()` hides it through a programmatic jump, whichever way the page moves.
 */
export function useAutoHide(enabled: boolean): {
  hidden: boolean;
  settle: () => void;
  reveal: () => void;
} {
  const [hidden, setHidden] = useState(false);
  const holdUntil = useRef(0);
  useEffect(() => {
    if (!enabled) return;
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (performance.now() < holdUntil.current) {
        last = y;
        return;
      }
      if (y < REVEAL_TOP) setHidden(false);
      else if (Math.abs(y - last) < SCROLL_SLOP) return;
      else setHidden(y > last);
      last = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [enabled]);
  const settle = useCallback(() => {
    holdUntil.current = performance.now() + 1000;
    setHidden(true);
  }, []);
  const reveal = useCallback(() => setHidden(false), []);
  return { hidden: enabled && hidden, settle, reveal };
}

/** Which chapter is being read: the last one whose top has passed the upper third. */
export function useActiveSection(ids: readonly string[]): string {
  const [active, setActive] = useState(ids[0] ?? '');
  const key = ids.join(' ');
  useEffect(() => {
    const list = key.split(' ');
    const update = () => {
      const line = window.innerHeight * 0.3;
      let current = list[0] ?? '';
      for (const id of list) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= line) current = id;
      }
      setActive(current);
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [key]);
  return active;
}

/**
 * Entering a guide (user ⇄ developer, back or forward through history, or from home) always
 * starts at the top: otherwise the router keeps the previous page's offset and the browser
 * restores an old one on back/forward, dropping the reader mid-chapter. Runs before paint,
 * with no smooth scroll. Moves inside the page (the contents' `#chapter` links) are left to
 * the browser; a direct link to a chapter lands on it (the browser can't, as the page loads
 * lazily).
 */
export function useScrollToTopOnEnter(): void {
  const { pathname, hash } = useLocation();
  const entered = useRef<string | null>(null);

  // Only while a guide is open: the rest of the app keeps the browser's own restoration.
  useEffect(() => {
    const { history } = window;
    const saved = history.scrollRestoration;
    history.scrollRestoration = 'manual';
    return () => {
      history.scrollRestoration = saved;
    };
  }, []);

  useLayoutEffect(() => {
    if (entered.current === pathname) return;
    entered.current = pathname;
    const target = hash ? document.getElementById(decodeURIComponent(hash.slice(1))) : null;
    if (target) target.scrollIntoView({ block: 'start', behavior: 'instant' });
    else window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [pathname, hash]);
}
