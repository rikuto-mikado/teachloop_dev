import { useSyncExternalStore } from 'react';

/**
 * UI language (Japanese first, English as a second language).
 *
 * The copy objects (`hostCopy`, `studentCopy`, …) are `localized` proxies: every property
 * read returns the active language's value, so components keep writing `hostCopy.x`. The
 * app root subscribes with `useLang()`, so switching re-renders the whole tree in place —
 * no remount, the WebSocket, drafts and open dialogs survive.
 */
export type Lang = 'ja' | 'en';

const KEY = 'teachloop.lang';
const listeners = new Set<() => void>();

function detect(): Lang {
  try {
    const saved = window.localStorage.getItem(KEY);
    if (saved === 'ja' || saved === 'en') return saved;
  } catch {
    /* storage unavailable */
  }
  // First visit: follow the browser. A Japanese browser (or none set) gets Japanese.
  const langs = typeof navigator === 'undefined' ? [] : navigator.languages;
  const first = langs[0] ?? (typeof navigator === 'undefined' ? '' : navigator.language);
  return !first || first.toLowerCase().startsWith('ja') ? 'ja' : 'en';
}

let current: Lang = typeof window === 'undefined' ? 'ja' : detect();
applyDocument(current);

function applyDocument(lang: Lang): void {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = lang;
}

export function getLang(): Lang {
  return current;
}

export function setLang(lang: Lang, persist = true): void {
  if (persist) {
    try {
      window.localStorage.setItem(KEY, lang);
    } catch {
      /* storage unavailable — the choice lasts for this page only */
    }
  }
  if (lang === current) return;
  current = lang;
  applyDocument(lang);
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** The active language; re-renders the caller when it changes. */
export function useLang(): Lang {
  return useSyncExternalStore(subscribe, getLang, () => 'ja' as const);
}

/**
 * One object per language with the same shape; reads go to the active language.
 * `en` is checked against the Japanese shape, so a missing or mistyped key fails the build.
 */
export function localized<T extends object>(table: { ja: T; en: NoInfer<T> }): T {
  return new Proxy(table.ja, {
    get(_target, prop) {
      return Reflect.get(table[current], prop) as unknown;
    },
    has(_target, prop) {
      return Reflect.has(table[current], prop);
    },
    ownKeys() {
      return Reflect.ownKeys(table[current]);
    },
    getOwnPropertyDescriptor(_target, prop) {
      return Reflect.getOwnPropertyDescriptor(table[current], prop);
    },
  });
}

/** Pick by language for one-off values (e.g. a locale for `Intl`). */
export function byLang<T>(values: Record<Lang, T>): T {
  return values[current];
}
