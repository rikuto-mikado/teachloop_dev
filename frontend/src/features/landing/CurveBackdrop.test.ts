import { describe, expect, it } from 'vitest';
import { STRAND_COUNT, strandsAt } from './ribbon';

describe('CurveBackdrop ribbon', () => {
  it('draws every strand as one cubic curve', () => {
    const strands = strandsAt(0);
    expect(strands).toHaveLength(STRAND_COUNT);
    for (const s of strands) expect(s.d).toMatch(/^M-?[\d.]+,-?[\d.]+ C(-?[\d.]+,-?[\d.]+ ?){3}$/);
  });

  it('twists: strands move over time and pass in front of each other', () => {
    const a = strandsAt(0);
    const b = strandsAt(5);
    expect(a.map((s) => s.d)).not.toEqual(b.map((s) => s.d));
    const depths = a.map((s) => s.depth);
    expect(Math.max(...depths)).toBeGreaterThan(0.8);
    expect(Math.min(...depths)).toBeLessThan(0.2);
  });

  it('stays anchored near the top-center and the right edge', () => {
    for (const t of [0, 3, 9, 17]) {
      for (const s of strandsAt(t)) {
        const nums = s.d.match(/-?[\d.]+/g)?.map(Number) ?? [];
        const [x0, y0] = nums;
        const [x3, y3] = nums.slice(-2);
        expect(Math.abs((x0 ?? 0) - 0)).toBeLessThan(20);
        expect(Math.abs((y0 ?? 0) - 0)).toBeLessThan(20);
        expect(Math.abs((x3 ?? 0) - 1000)).toBeLessThan(40);
        expect(Math.abs((y3 ?? 0) - 560)).toBeLessThan(40);
      }
    }
  });
});
