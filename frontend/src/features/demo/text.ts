/** Small text helpers shared by the demo's script picker and reply engine. */

/**
 * A small deterministic hash in [0, 1): every bot computes the same "random" choice from
 * the same seed, so independent bots agree on variants and timing without talking.
 */
export function hash(text: string): number {
  let h = 2166136261;
  for (const ch of text) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return (h >>> 0) / 4294967296;
}

/**
 * Loose form for matching what people type: full-width → half-width (NFKC), lower case,
 * curly apostrophes and minus signs folded, runs of spaces collapsed.
 */
export function normalize(text: string): string {
  return text
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[‘’`]/g, "'")
    .replace(/[−–]/g, '-')
    .replace(/\s+/g, ' ')
    .trim();
}

/** `normalize` without any spaces (Japanese has none; "x = 2" and "x=2" match alike). */
export function compact(text: string): string {
  return normalize(text).replace(/\s/g, '');
}
