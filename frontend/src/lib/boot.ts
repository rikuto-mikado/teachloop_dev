/**
 * Boot: index.html paints the brand loader (`#tl-boot`, beside `#root`) before any JS runs.
 * The app lets it go here once React has committed its first render.
 *
 * - The home page (`/`, reloads included): a brief brand intro. The Meeting Loop stays at
 *   least `SPLASH_MIN_MS` after the first paint and until the web fonts are in (so the page
 *   beneath appears finished), but never past `SPLASH_MAX_MS` — slow assets never hang it.
 *   Then it lifts and dissolves (`SPLASH_EXIT_MS`).
 * - Everything else (a QR join straight into /room/…, the host console, reduced motion):
 *   it goes at once, never delaying anyone. A lazy route's `PageSpinner` has already taken
 *   over its animation in the same commit, so nothing jumps.
 */
let booted = false;

/** The least time the intro stays after the first paint: a deliberate beat, never a blink. */
export const SPLASH_MIN_MS = 1000;
/** Failsafe: the intro lets go by now (after the first paint), whatever is still loading. */
export const SPLASH_MAX_MS = 1800;
/** Matches `.tl-loader--exit` in index.html. */
export const SPLASH_EXIT_MS = 700;

/**
 * Whether the app has committed its first render. Until then a loader on screen is the
 * one index.html painted, so `PageSpinner` takes over from it without its fade-in delay.
 */
export function hasBooted(): boolean {
  return booted;
}

export function markBooted(): void {
  booted = true;
}

/** The intro plays on every home-page load (reloads too), and only with motion allowed. */
export function wantsSplash({
  pathname,
  reducedMotion,
}: {
  pathname: string;
  reducedMotion: boolean;
}): boolean {
  return pathname === '/' && !reducedMotion;
}

/** When the page first painted (the loader appeared), in `performance.now()` time. */
function firstPaintAt(): number {
  // No paint yet (or no paint timing): the loader is only about to appear, so the hold
  // counts from now — the intro is always seen for its whole length.
  if (typeof performance.getEntriesByType !== 'function') return performance.now();
  const paints = performance.getEntriesByType('paint');
  const first = paints.find((p) => p.name === 'first-paint') ?? paints[0];
  return first?.startTime ?? performance.now();
}

/** Resolves once the web fonts are in (at once where the Font Loading API is missing). */
function fontsReady(): Promise<unknown> {
  return typeof document.fonts === 'object' && 'ready' in document.fonts
    ? document.fonts.ready
    : Promise.resolve();
}

/**
 * Let index.html's loader go: at once, or — on the home page — after the intro's hold and
 * exit. Safe to call more than once (StrictMode runs effects twice).
 */
export function releaseBootLoader(pathname: string): void {
  const loader = document.getElementById('tl-boot');
  if (!loader || loader.dataset.releasing) return;
  loader.dataset.releasing = '1';
  const reducedMotion =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!wantsSplash({ pathname, reducedMotion })) {
    loader.remove();
    return;
  }
  // The page underneath is live from the start: screen readers and keyboards reach it.
  loader.removeAttribute('role');
  loader.setAttribute('aria-hidden', 'true');

  const paintedAt = firstPaintAt();
  const since = () => performance.now() - paintedAt;
  let exiting = false;
  const exit = () => {
    if (exiting) return;
    exiting = true;
    loader.classList.add('tl-loader--exit');
    window.setTimeout(() => loader.remove(), SPLASH_EXIT_MS);
  };
  // Failsafe first, so nothing below can keep the intro up past SPLASH_MAX_MS.
  window.setTimeout(exit, Math.max(0, SPLASH_MAX_MS - since()));
  void fontsReady().then(() => {
    window.setTimeout(exit, Math.max(0, SPLASH_MIN_MS - since()));
  });
}
