import { useId } from 'react';

/**
 * Landing-page backdrop: a soft lavender field in the top-right corner, bounded by one
 * smooth curve that sweeps from the top-center down to the right edge, with two fine
 * "flow lines" echoing it. Pure SVG + theme tokens, so it follows dark mode.
 *
 * The SVG is anchored to the top-right and sized per breakpoint (preserveAspectRatio="none"),
 * so on every screen the curve starts near the top-center and lands on the right edge
 * beside the hero. Strokes use non-scaling-stroke, so lines stay crisp and even however
 * the box is proportioned.
 */
export function CurveBackdrop() {
  const id = useId().replace(/:/g, '');
  const fill = `${id}-fill`;
  const glow = `${id}-glow`;
  const line = `${id}-line`;
  const soften = `${id}-soften`;

  // viewBox 1000 × 800: x=0 lands near the page's top-center on desktop.
  const curve = 'M0,0 C330,40 700,150 1000,560';

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1000 800"
      preserveAspectRatio="none"
      className="pointer-events-none absolute top-0 right-0 -z-10 h-[min(30rem,58dvh)] w-[60vw] max-w-none sm:h-[min(34rem,55dvh)] lg:h-[max(40rem,48vw)] lg:w-[max(52rem,60vw)]"
    >
      <defs>
        {/* Strongest in the corner, dissolving towards the curve. */}
        <radialGradient id={fill} cx="1000" cy="0" r="1000" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="var(--brand)" stopOpacity="0.22" />
          <stop offset="0.45" stopColor="#a78bfa" stopOpacity="0.14" />
          <stop offset="1" stopColor="var(--brand)" stopOpacity="0.02" />
        </radialGradient>
        <radialGradient id={glow} cx="860" cy="120" r="420" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#c4b5fd" stopOpacity="0.35" />
          <stop offset="1" stopColor="#c4b5fd" stopOpacity="0" />
        </radialGradient>
        {/* Lines fade in from the top and out at the right edge. */}
        <linearGradient id={line} x1="0" y1="0" x2="1000" y2="560" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="var(--brand)" stopOpacity="0" />
          <stop offset="0.35" stopColor="var(--brand)" stopOpacity="0.35" />
          <stop offset="0.75" stopColor="var(--ok)" stopOpacity="0.25" />
          <stop offset="1" stopColor="var(--ok)" stopOpacity="0" />
        </linearGradient>
        <filter id={soften} x="-10%" y="-10%" width="120%" height="120%">
          <feGaussianBlur stdDeviation="14" />
        </filter>
      </defs>

      {/* The tinted region above the curve, with a feathered edge. */}
      <path d={`${curve} L1000,0 Z`} fill={`url(#${fill})`} filter={`url(#${soften})`} />
      <circle cx="860" cy="120" r="420" fill={`url(#${glow})`} />

      {/* Flow lines, drifting very slowly (static under prefers-reduced-motion). */}
      <g fill="none" strokeLinecap="round" className="animate-curve-drift">
        <path
          d={curve}
          stroke={`url(#${line})`}
          strokeWidth="2"
          vectorEffect="non-scaling-stroke"
        />
        <path
          d="M70,-10 C400,50 760,190 1000,640"
          stroke={`url(#${line})`}
          strokeWidth="1.25"
          vectorEffect="non-scaling-stroke"
        />
        <path
          d="M150,-20 C470,60 820,230 1000,720"
          stroke={`url(#${line})`}
          strokeWidth="0.75"
          opacity="0.7"
          vectorEffect="non-scaling-stroke"
        />
      </g>
    </svg>
  );
}
