import { useSyncExternalStore } from 'react';

/**
 * Colour theme: follow the device (default), or always light / always dark.
 * Applied as `data-theme` on <html> (index.css keys the dark tokens and the `dark:` variant
 * off it). index.html sets it from storage before first paint, so there is no flash.
 */
export type ThemeChoice = 'system' | 'light' | 'dark';

const KEY = 'teachloop.theme';
const listeners = new Set<() => void>();

function read(): ThemeChoice {
  try {
    const saved = window.localStorage.getItem(KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    /* storage unavailable */
  }
  return 'system';
}

let current: ThemeChoice = typeof window === 'undefined' ? 'system' : read();
apply(current);

function apply(choice: ThemeChoice): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (choice === 'system') root.removeAttribute('data-theme');
  else root.setAttribute('data-theme', choice);
  // The browser chrome (mobile address bar) follows too.
  const dark =
    choice === 'dark' ||
    (choice === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  for (const meta of document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')) {
    if (choice === 'system') {
      meta.content = meta.dataset.system ?? meta.content;
      if (meta.dataset.media) meta.media = meta.dataset.media;
    } else {
      meta.dataset.system ??= meta.content;
      meta.dataset.media ??= meta.media;
      meta.media = 'all';
      meta.content = dark ? '#0b1020' : '#f6f7fb';
    }
  }
}

export function getTheme(): ThemeChoice {
  return current;
}

export function setTheme(choice: ThemeChoice): void {
  try {
    if (choice === 'system') window.localStorage.removeItem(KEY);
    else window.localStorage.setItem(KEY, choice);
  } catch {
    /* the choice lasts for this page only */
  }
  if (choice === current) return;
  current = choice;
  apply(choice);
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useTheme(): ThemeChoice {
  return useSyncExternalStore(subscribe, getTheme, () => 'system' as const);
}
