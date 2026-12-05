import { useLayoutEffect, useRef, useState } from 'react';
import { cn } from '@/lib/cn';
import { commonCopy } from '@/lib/commonCopy';
import { hasBooted } from '@/lib/boot';

const MARK = '.tl-loader__mark';

/**
 * When each of the boot loader's Meeting Loop animations started (timeline time), in
 * document order. Read while rendering: index.html's loader is still on the page until the
 * app lets it go (lib/boot.ts), right after this commit.
 */
function bootStarts(): (number | null)[] {
  const mark = document.querySelector(`#tl-boot ${MARK}`);
  if (!mark || !('getAnimations' in mark)) return [];
  return mark
    .getAnimations({ subtree: true })
    .map((a) => (typeof a.startTime === 'number' ? a.startTime : null));
}

/**
 * The Meeting Loop: LogoMark's two arcs and dots (same paths), without the tile. The same
 * markup as index.html's `#tl-boot` (PageSpinner.test checks), styled by its `.tl-loop`
 * classes: the halves glide together, hold the loop still for a beat, part and swap.
 */
export function MeetingLoop() {
  return (
    <span className="tl-loader__mark" aria-hidden="true">
      <svg className="tl-loop" viewBox="12 12 40 40">
        <g className="tl-loop__turn">
          <g className="tl-loop__half tl-loop__half--a">
            <path className="tl-loop__arc" d="M20 34a12 12 0 0 1 20.5-8.5" />
            <circle className="tl-loop__dot" cx="41" cy="22" r="4" />
          </g>
          <g className="tl-loop__half tl-loop__half--b">
            <path className="tl-loop__arc" d="M44 30a12 12 0 0 1-20.5 8.5" />
            <circle className="tl-loop__dot" cx="23" cy="42" r="4" />
          </g>
        </g>
      </svg>
    </span>
  );
}

/**
 * The brand signature under the loop: the wordmark and a wide-tracked eyebrow. Brand
 * artwork, the same in every language and hidden from screen readers (the loading words
 * carry the meaning).
 */
export function LoaderCaption() {
  return (
    <span className="tl-loader__caption" aria-hidden="true">
      <span className="tl-loader__wordmark">
        TeachLoop<span className="tl-loader__tld">.com</span>
      </span>
      <span className="tl-loader__eyebrow">Peer Teaching</span>
    </span>
  );
}

/**
 * The brand loader while a route loads: the Meeting Loop and its caption, styled by the
 * `.tl-loader` / `.tl-loop` classes index.html defines for the first paint.
 * - Right after boot it replaces index.html's identical loader in place: same position,
 *   and its animations take over the boot loader's start times, so the halves carry on
 *   exactly where they were, without a jump.
 * - Later (a lazy route) it fades in after 150 ms, so quick loads never flash it.
 * - The loading words are for screen readers only and take no space.
 */
export function PageSpinner({ label = commonCopy.loading }: { label?: string }) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [timing] = useState(() => {
    const handOff = !hasBooted();
    return { handOff, starts: handOff ? bootStarts() : [] };
  });
  useLayoutEffect(() => {
    const mark = ref.current?.querySelector(MARK);
    if (!timing.handOff || !mark || !('getAnimations' in mark)) return;
    const animations = mark.getAnimations({ subtree: true });
    // Same markup, same classes: the animations line up one to one, in document order.
    if (animations.length !== timing.starts.length) return;
    animations.forEach((animation, i) => {
      const start = timing.starts[i];
      if (typeof start === 'number') animation.startTime = start;
    });
  }, [timing]);
  return (
    <div
      ref={ref}
      className={cn('tl-loader', !timing.handOff && 'tl-loader--delayed')}
      role="status"
      aria-live="polite"
    >
      <div className="tl-loader__stack">
        <MeetingLoop />
        <LoaderCaption />
        <span className="tl-loader__label">{label}</span>
      </div>
    </div>
  );
}
