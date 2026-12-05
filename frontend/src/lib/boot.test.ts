import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  releaseBootLoader,
  SPLASH_EXIT_MS,
  SPLASH_MAX_MS,
  SPLASH_MIN_MS,
  wantsSplash,
} from './boot';

function mountLoader(): HTMLElement {
  const loader = document.createElement('div');
  loader.id = 'tl-boot';
  loader.setAttribute('role', 'status');
  document.body.append(loader);
  return loader;
}

function setReducedMotion(reduce: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: reduce && query.includes('reduce'),
    media: query,
  }));
}

/** Fonts that arrive when the test says so. */
function stubFonts(): () => void {
  let arrive: () => void = () => undefined;
  const ready = new Promise<void>((resolve) => {
    arrive = resolve;
  });
  Object.defineProperty(document, 'fonts', { configurable: true, value: { ready } });
  return arrive;
}

beforeEach(() => {
  // performance.now too: the hold is measured on it, so the timings below stay exact.
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] });
  setReducedMotion(false);
});

afterEach(() => {
  document.getElementById('tl-boot')?.remove();
  Reflect.deleteProperty(document, 'fonts');
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('wantsSplash', () => {
  it('plays on home-page loads with motion allowed', () => {
    expect(wantsSplash({ pathname: '/', reducedMotion: false })).toBe(true);
    expect(wantsSplash({ pathname: '/', reducedMotion: true })).toBe(false);
    // QR joins, the console and the join page never wait for it.
    for (const pathname of ['/room/482910', '/host/482910', '/join'])
      expect(wantsSplash({ pathname, reducedMotion: false })).toBe(false);
  });
});

describe('releaseBootLoader', () => {
  it('lets go at once on a room join (never delays classroom entry)', () => {
    const loader = mountLoader();
    releaseBootLoader('/room/482910');
    expect(loader.isConnected).toBe(false);
  });

  it('lets go at once on the host console', () => {
    const loader = mountLoader();
    releaseBootLoader('/host/482910');
    expect(loader.isConnected).toBe(false);
  });

  it('holds the home page for the minimum once fonts are in, then exits', async () => {
    const arrive = stubFonts();
    const loader = mountLoader();
    releaseBootLoader('/');
    releaseBootLoader('/'); // StrictMode's second effect run changes nothing
    // The page beneath is already live for assistive tech.
    expect(loader).toHaveAttribute('aria-hidden', 'true');
    expect(loader).not.toHaveAttribute('role');

    arrive();
    await vi.advanceTimersByTimeAsync(SPLASH_MIN_MS - 1);
    expect(loader).not.toHaveClass('tl-loader--exit');
    await vi.advanceTimersByTimeAsync(1);
    expect(loader).toHaveClass('tl-loader--exit');
    expect(loader.isConnected).toBe(true);
    await vi.advanceTimersByTimeAsync(SPLASH_EXIT_MS);
    expect(loader.isConnected).toBe(false);
  });

  it('waits for late fonts past the minimum', async () => {
    const arrive = stubFonts();
    const loader = mountLoader();
    releaseBootLoader('/');
    await vi.advanceTimersByTimeAsync(SPLASH_MIN_MS + 300);
    expect(loader).not.toHaveClass('tl-loader--exit');
    arrive();
    await vi.advanceTimersByTimeAsync(0);
    expect(loader).toHaveClass('tl-loader--exit');
  });

  it('never hangs: the failsafe lets go even if fonts never arrive', async () => {
    stubFonts();
    const loader = mountLoader();
    releaseBootLoader('/');
    await vi.advanceTimersByTimeAsync(SPLASH_MAX_MS - 1);
    expect(loader).not.toHaveClass('tl-loader--exit');
    await vi.advanceTimersByTimeAsync(1);
    expect(loader).toHaveClass('tl-loader--exit');
    await vi.advanceTimersByTimeAsync(SPLASH_EXIT_MS);
    expect(loader.isConnected).toBe(false);
  });

  it('plays again on a reload of the home page (no once-per-tab memory)', async () => {
    stubFonts()();
    const first = mountLoader();
    releaseBootLoader('/');
    await vi.advanceTimersByTimeAsync(SPLASH_MIN_MS + SPLASH_EXIT_MS);
    expect(first.isConnected).toBe(false);

    const again = mountLoader();
    releaseBootLoader('/');
    expect(again.isConnected).toBe(true);
    expect(again).toHaveAttribute('aria-hidden', 'true');
  });

  it('skips the intro with reduced motion', () => {
    setReducedMotion(true);
    const loader = mountLoader();
    releaseBootLoader('/');
    expect(loader.isConnected).toBe(false);
  });
});
