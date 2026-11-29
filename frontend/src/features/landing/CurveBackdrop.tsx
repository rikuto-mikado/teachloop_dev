import { useEffect, useId, useRef } from 'react';
import { CURVE as P, strandsAt, type Strand } from './ribbon';

/**
 * Landing-page backdrop: a soft lavender field in the top-right corner, bounded by one
 * sweeping curve (top-center → right edge). Along it, a ribbon of fine strands twists
 * slowly like a loose helix — each strand swings around the curve with its own phase,
 * brighter and thicker while it passes "in front" — and a faint glint glides along the
 * ribbon now and then. It reads as gentle, floating motion rather than an animation.
 *
 * Implementation: plain SVG. The strands are recomputed per frame (a handful of
 * `d` attributes — no React re-renders) and only while the backdrop is on screen and
 * the tab is visible. Under prefers-reduced-motion everything is drawn once, static.
 *
 * The SVG is anchored top-right and stretched per breakpoint (preserveAspectRatio="none")
 * so the curve always starts near the top-center and lands on the right edge; strokes
 * use non-scaling-stroke so the lines stay crisp whatever the box proportions.
 */

function applyStrands(paths: (SVGPathElement | null)[], strands: Strand[]): void {
  strands.forEach((strand, i) => {
    const el = paths[i];
    if (!el) return;
    el.setAttribute('d', strand.d);
    el.setAttribute('stroke-opacity', (0.16 + 0.62 * strand.depth).toFixed(3));
    el.setAttribute('stroke-width', (0.7 + 1.5 * strand.depth).toFixed(2));
  });
}

export function CurveBackdrop() {
  const id = useId().replace(/:/g, '');
  const fill = `${id}-fill`;
  const glow = `${id}-glow`;
  const line = `${id}-line`;
  const glint = `${id}-glint`;
  const soften = `${id}-soften`;
  const svgRef = useRef<SVGSVGElement | null>(null);
  const pathsRef = useRef<(SVGPathElement | null)[]>([]);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // A pleasant resting pose, also used as the static image.
    applyStrands(pathsRef.current, strandsAt(2.4));
    if (reduced) return;

    let frame = 0;
    let visible = !document.hidden;
    let onScreen = true;
    const start = performance.now() - 2400;
    const tick = (now: number) => {
      applyStrands(pathsRef.current, strandsAt((now - start) / 1000));
      frame = requestAnimationFrame(tick);
    };
    const update = () => {
      cancelAnimationFrame(frame);
      if (visible && onScreen) frame = requestAnimationFrame(tick);
    };
    const onVisibility = () => {
      visible = !document.hidden;
      update();
    };
    const observer =
      typeof IntersectionObserver === 'function'
        ? new IntersectionObserver(([entry]) => {
            onScreen = entry?.isIntersecting ?? true;
            update();
          })
        : null;
    observer?.observe(svg);
    document.addEventListener('visibilitychange', onVisibility);
    update();
    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  const curve = `M${P[0].join(',')} C${P[1].join(',')} ${P[2].join(',')} ${P[3].join(',')}`;
  const initial = strandsAt(2.4);

  return (
    <svg
      ref={svgRef}
      aria-hidden="true"
      viewBox="0 0 1000 800"
      preserveAspectRatio="none"
      className="pointer-events-none absolute top-0 right-0 -z-10 h-[min(30rem,58dvh)] w-[64vw] max-w-none sm:h-[min(34rem,55dvh)] lg:h-[max(40rem,48vw)] lg:w-[max(52rem,60vw)]"
    >
      <defs>
        {/* Strongest in the corner, dissolving towards the curve. */}
        <radialGradient id={fill} cx="1000" cy="0" r="1000" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="var(--brand)" stopOpacity="0.2" />
          <stop offset="0.45" stopColor="#a78bfa" stopOpacity="0.12" />
          <stop offset="1" stopColor="var(--brand)" stopOpacity="0.015" />
        </radialGradient>
        <radialGradient id={glow} cx="860" cy="120" r="420" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#c4b5fd" stopOpacity="0.32" />
          <stop offset="1" stopColor="#c4b5fd" stopOpacity="0" />
        </radialGradient>
        {/* Strands fade in from the top and out at the right edge. */}
        <linearGradient id={line} x1="0" y1="0" x2="1000" y2="560" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="var(--brand)" stopOpacity="0" />
          <stop offset="0.3" stopColor="var(--brand)" stopOpacity="0.55" />
          <stop offset="0.62" stopColor="#8b7cf6" stopOpacity="0.5" />
          <stop offset="0.86" stopColor="var(--ok)" stopOpacity="0.38" />
          <stop offset="1" stopColor="var(--ok)" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={glint} x1="0" y1="0" x2="1000" y2="560" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="0.25" stopColor="#ffffff" stopOpacity="0.9" />
          <stop offset="0.85" stopColor="#e0e7ff" stopOpacity="0.8" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <filter id={soften} x="-10%" y="-10%" width="120%" height="120%">
          <feGaussianBlur stdDeviation="14" />
        </filter>
      </defs>

      {/* The tinted region above the curve, with a feathered edge; it breathes slowly. */}
      <g className="origin-[100%_0%] animate-backdrop-breathe">
        <path d={`${curve} L1000,0 Z`} fill={`url(#${fill})`} filter={`url(#${soften})`} />
        <circle cx="860" cy="120" r="420" fill={`url(#${glow})`} />
      </g>

      {/* The twisting ribbon. */}
      <g fill="none" strokeLinecap="round" stroke={`url(#${line})`}>
        {initial.map((strand, i) => (
          <path
            key={i}
            ref={(el) => {
              pathsRef.current[i] = el;
            }}
            d={strand.d}
            vectorEffect="non-scaling-stroke"
          />
        ))}
      </g>

      {/* A faint glint gliding along the curve every few seconds. */}
      <path
        d={curve}
        fill="none"
        stroke={`url(#${glint})`}
        strokeWidth="2.2"
        strokeLinecap="round"
        pathLength={1}
        strokeDasharray="0.07 1.2"
        vectorEffect="non-scaling-stroke"
        className="animate-curve-glint motion-reduce:hidden"
      />
    </svg>
  );
}
