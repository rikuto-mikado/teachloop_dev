import { useCallback, useSyncExternalStore } from 'react';

export interface ViewportRect {
  height: number;
  offsetTop: number;
}

const subscribeNoop = () => () => undefined;

function readKey(): string | null {
  const vv = window.visualViewport;
  if (!vv) return null;
  return `${Math.round(vv.height)}:${Math.round(vv.offsetTop)}`;
}

/**
 * Tracks `window.visualViewport` height and top offset while `active`.
 * Keeps full-screen phone sheets (e.g. chat) fitted above iOS Safari / Android software keyboards
 * without pushing their headers off-screen.
 */
export function useVisualViewport(active: boolean): ViewportRect | null {
  const subscribe = useCallback(
    (onChange: () => void) => {
      if (!active) return () => undefined;
      const vv = window.visualViewport;
      if (!vv) return () => undefined;
      vv.addEventListener('resize', onChange);
      vv.addEventListener('scroll', onChange);
      return () => {
        vv.removeEventListener('resize', onChange);
        vv.removeEventListener('scroll', onChange);
      };
    },
    [active],
  );

  const key = useSyncExternalStore(
    active ? subscribe : subscribeNoop,
    active ? readKey : () => null,
    () => null,
  );
  if (!key) return null;
  const [h, t] = key.split(':');
  return { height: Number(h), offsetTop: Number(t) };
}
