import { describe, expect, it } from 'vitest';
import { clampView, FIT, fitSize, MAX_SCALE, panBy, toggleZoom, zoomAt, type View } from './zoom';

// A portrait phone viewer showing a wide (16:10) desktop screenshot.
const viewer = { w: 375, h: 640 };
const base = fitSize(viewer, 1440 / 900);

/** Where a content point (fitted coordinates) lands in the viewer. */
function onScreen(view: View, p: { x: number; y: number }) {
  const ox = (viewer.w - base.w) / 2;
  const oy = (viewer.h - base.h) / 2;
  return { x: ox + view.x + view.scale * p.x, y: oy + view.y + view.scale * p.y };
}

describe('figure viewer zoom', () => {
  it('fits the picture inside the viewer, keeping its shape', () => {
    expect(base.w).toBe(375);
    expect(base.h).toBeCloseTo(234.375);
    expect(fitSize({ w: 1000, h: 400 }, 1)).toEqual({ w: 400, h: 400 });
    expect(fitSize({ w: 0, h: 400 }, 1)).toEqual({ w: 0, h: 0 });
  });

  it('keeps the point under the fingers in place while zooming', () => {
    // At 3× the picture overflows both ways, so nothing gets clamped back into view.
    const at = { x: 120, y: 320 };
    const ox = (viewer.w - base.w) / 2;
    const oy = (viewer.h - base.h) / 2;
    const content = { x: at.x - ox, y: at.y - oy };
    const zoomed = zoomAt(FIT, 3, at, viewer, base);
    expect(zoomed.scale).toBe(3);
    const landed = onScreen(zoomed, content);
    expect(landed.x).toBeCloseTo(at.x);
    expect(landed.y).toBeCloseTo(at.y);
  });

  it('never zooms out past the fit, nor in past the maximum', () => {
    expect(zoomAt(FIT, 0.2, { x: 10, y: 10 }, viewer, base)).toEqual(clampView(FIT, viewer, base));
    expect(zoomAt(FIT, 99, { x: 10, y: 10 }, viewer, base).scale).toBe(MAX_SCALE);
  });

  it('never drags a gap open at the edges, and keeps a short picture centred', () => {
    const zoomed = zoomAt(FIT, 2, { x: 187, y: 320 }, viewer, base);
    const far = panBy(zoomed, 5000, 5000, viewer, base);
    // Width 750 > 375: the left edge stops at the viewer's left edge.
    expect(onScreen(far, { x: 0, y: 0 }).x).toBeCloseTo(0);
    // Height 468.75 < 640: stays centred vertically, however far it is dragged.
    expect(onScreen(far, { x: 0, y: 0 }).y).toBeCloseTo((640 - 468.75) / 2);
    const back = panBy(zoomed, -5000, 0, viewer, base);
    expect(onScreen(back, { x: base.w, y: 0 }).x).toBeCloseTo(375);
  });

  it('double-tap zooms in on the spot, and back out to the fit', () => {
    const at = { x: 300, y: 320 };
    const zoomed = toggleZoom(FIT, at, viewer, base);
    expect(zoomed.scale).toBeGreaterThanOrEqual(2);
    expect(toggleZoom(zoomed, at, viewer, base)).toEqual(clampView(FIT, viewer, base));
  });
});
