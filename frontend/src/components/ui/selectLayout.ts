/** Pure layout and keyboard geometry for `CompactSelect`'s tiles. */

/** Option indexes per visual row: an optional full-width lead row, then `columns` a row. */
export function layoutRows(count: number, columns: number, lead: boolean): number[][] {
  const rows: number[][] = [];
  let i = 0;
  if (lead && count > 0) {
    rows.push([0]);
    i = 1;
  }
  const step = Math.max(1, columns);
  for (; i < count; i += step) {
    rows.push(Array.from({ length: Math.min(step, count - i) }, (_, k) => i + k));
  }
  return rows;
}

/**
 * The option visually above / below `index`. Rows stretch their tiles to the full width,
 * so the target is the tile whose centre is nearest (a 2-tile row under a 3-tile row).
 */
export function verticalNeighbour(rows: number[][], index: number, delta: 1 | -1): number {
  const r = rows.findIndex((row) => row.includes(index));
  const from = rows[r];
  const to = rows[r + delta];
  if (!from || !to) return index;
  // Out of a full-width row: the start of the next one (reading order), like a list.
  if (from.length === 1) return to[0] ?? index;
  const centre = (from.indexOf(index) + 0.5) / from.length;
  let best = to[0] ?? index;
  let bestDistance = Infinity;
  to.forEach((candidate, k) => {
    const distance = Math.abs((k + 0.5) / to.length - centre);
    if (distance < bestDistance - 1e-9) {
      best = candidate;
      bestDistance = distance;
    }
  });
  return best;
}
