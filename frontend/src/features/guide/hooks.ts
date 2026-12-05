import { useEffect, useState } from 'react';

/** Ask search engines not to index or follow the page while it is mounted. */
export function useNoIndex(): void {
  useEffect(() => {
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex, nofollow';
    document.head.appendChild(meta);
    return () => meta.remove();
  }, []);
}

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
