/**
 * Pan & zoom for the guide's figure viewer, as pure functions (the viewer only feeds them
 * pointer positions). Coordinates are CSS pixels inside the viewer; the content is first
 * fitted ("contain") and centred, then scaled from its own top-left corner and offset.
 */

export interface Size {
  w: number;
  h: number;
}

export interface View {
  /** 1 = fitted to the viewer. */
  scale: number;
  /** Offset of the scaled content from its fitted, centred position. */
  x: number;
  y: number;
}

export const FIT: View = { scale: 1, x: 0, y: 0 };
export const MAX_SCALE = 5;
/** The step for buttons, keys and double-tap. */
export const ZOOM_STEP = 2;

/** The content's size when fitted inside the viewer, keeping its aspect ratio. */
export function fitSize(viewer: Size, ratio: number): Size {
  if (viewer.w <= 0 || viewer.h <= 0 || ratio <= 0) return { w: 0, h: 0 };
  const w = Math.min(viewer.w, viewer.h * ratio);
  return { w, h: w / ratio };
}

function clampAxis(offset: number, viewer: number, base: number, scale: number): number {
  const origin = (viewer - base) / 2;
  const size = base * scale;
  // Smaller than the viewer: stays centred. Larger: no gap may open at either edge.
  if (size <= viewer) return (viewer - size) / 2 - origin;
  return Math.min(-origin, Math.max(viewer - size - origin, offset));
}

/** Keeps the scale within bounds and the picture covering (or centred in) the viewer. */
export function clampView(view: View, viewer: Size, base: Size): View {
  const scale = Math.min(MAX_SCALE, Math.max(1, view.scale));
  return {
    scale,
    x: clampAxis(view.x, viewer.w, base.w, scale),
    y: clampAxis(view.y, viewer.h, base.h, scale),
  };
}

/** Zooms to `scale` keeping the content point under `at` (viewer coordinates) in place. */
export function zoomAt(
  view: View,
  scale: number,
  at: { x: number; y: number },
  viewer: Size,
  base: Size,
): View {
  const next = Math.min(MAX_SCALE, Math.max(1, scale));
  const ox = (viewer.w - base.w) / 2;
  const oy = (viewer.h - base.h) / 2;
  const k = next / view.scale;
  return clampView(
    {
      scale: next,
      x: at.x - ox - k * (at.x - ox - view.x),
      y: at.y - oy - k * (at.y - oy - view.y),
    },
    viewer,
    base,
  );
}

/** Moves the picture by a drag of (dx, dy), within bounds. */
export function panBy(view: View, dx: number, dy: number, viewer: Size, base: Size): View {
  return clampView({ ...view, x: view.x + dx, y: view.y + dy }, viewer, base);
}

/** Double-tap: zoom in on the spot, or back to the fitted view when already zoomed. */
export function toggleZoom(
  view: View,
  at: { x: number; y: number },
  viewer: Size,
  base: Size,
): View {
  if (view.scale > 1.01) return clampView(FIT, viewer, base);
  // A wide diagram on a portrait phone needs more than one step to be readable.
  const fill = Math.max(ZOOM_STEP, Math.min(MAX_SCALE, viewer.h / Math.max(1, base.h)));
  return zoomAt(view, Math.min(fill, 3.5), at, viewer, base);
}
