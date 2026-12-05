import { useCallback, useSyncExternalStore } from 'react';

/**
 * Whether a media query matches, kept in sync with the window. Used where a layout has to
 * render different markup (not just restyle it), so nothing is rendered twice and hidden.
 */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const list = window.matchMedia(query);
      list.addEventListener('change', onChange);
      return () => list.removeEventListener('change', onChange);
    },
    [query],
  );
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false,
  );
}

/** The host console's wide layout (Tailwind `lg`). */
export const WIDE_QUERY = '(min-width: 64rem)';
/** Phones (below Tailwind `sm`): groups become a compact list. */
export const PHONE_QUERY = '(max-width: 39.99rem)';
/** Student screens on tablets, Chromebooks and desktops (Tailwind `md`); below is the phone. */
export const STUDENT_WIDE_QUERY = '(min-width: 48rem)';
