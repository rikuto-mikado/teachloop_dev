/** The twisting ribbon of the landing backdrop: pure geometry (see CurveBackdrop.tsx). */

type Vec = readonly [number, number];

// The guiding curve in viewBox units (1000 × 800): a cubic Bézier.
export const CURVE: readonly [Vec, Vec, Vec, Vec] = [
  [0, 0],
  [330, 40],
  [700, 150],
  [1000, 560],
];

function unitNormal(a: Vec, b: Vec): Vec {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy) || 1;
  return [-dy / len, dx / len];
}

// Normal at each control point (from the neighbouring tangent).
const N: readonly [Vec, Vec, Vec, Vec] = [
  unitNormal(CURVE[0], CURVE[1]),
  unitNormal(CURVE[0], CURVE[2]),
  unitNormal(CURVE[1], CURVE[3]),
  unitNormal(CURVE[2], CURVE[3]),
];

// Swing per control point: pinched at the ends, widest in the middle (a ribbon).
const AMPLITUDE = [14, 64, 84, 34] as const;
// Phase lag along the curve: what turns parallel swinging into a twist.
const LAG = [0, 1.35, 2.7, 4.05] as const;

export const STRAND_COUNT = 7;
const SPEED = 0.32; // radians per second: one slow turn every ~20 s

export interface Strand {
  d: string;
  /** 0 (behind) … 1 (in front) */
  depth: number;
}

/** The ribbon at time `t` (seconds). Pure, so it can be tested and drawn statically. */
export function strandsAt(t: number, count: number = STRAND_COUNT): Strand[] {
  const turn = t * SPEED;
  const breathe = 1 + 0.14 * Math.sin(t * 0.21); // the whole ribbon gently swells
  const out: Strand[] = [];
  for (let i = 0; i < count; i++) {
    const phase = turn + (i / count) * Math.PI * 2;
    const pts = CURVE.map((p, k) => {
      const lag = LAG[k] ?? 0;
      const amp = (AMPLITUDE[k] ?? 0) * breathe;
      const n = N[k] ?? [0, 0];
      const o = amp * Math.sin(phase + lag);
      return [p[0] + n[0] * o, p[1] + n[1] * o] as const;
    });
    const [a, b, c, e] = pts as unknown as [Vec, Vec, Vec, Vec];
    const f = (v: number) => v.toFixed(1);
    out.push({
      d: `M${f(a[0])},${f(a[1])} C${f(b[0])},${f(b[1])} ${f(c[0])},${f(c[1])} ${f(e[0])},${f(e[1])}`,
      // In front when the strand is at the outer middle of its swing.
      depth: 0.5 + 0.5 * Math.cos(phase + (LAG[1] + LAG[2]) / 2),
    });
  }
  return out;
}
