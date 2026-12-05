import type { DevChapter, DiagramName } from './copy';

/** The wide layouts' viewBox sizes (the zoom viewer fits them by aspect ratio). */
export const WIDE_SIZE: Record<DiagramName, { w: number; h: number }> = {
  system: { w: 1000, h: 600 },
  modules: { w: 1000, h: 530 },
  lifecycle: { w: 1000, h: 610 },
  security: { w: 1000, h: 590 },
};

/**
 * For each chapter, for each block: the number its diagram gets (diagrams are numbered
 * through the whole guide). A non-diagram block holds the number the next diagram will get.
 */
export function diagramNumbers(chapters: readonly DevChapter[]): number[][] {
  let next = 1;
  return chapters.map((chapter) =>
    chapter.blocks.map((block) => {
      const n = next;
      if (block.kind === 'diagram') next += 1;
      return n;
    }),
  );
}

/** Every diagram in reading order. */
export function diagramsUsed(chapters: readonly DevChapter[]): string[] {
  return chapters.flatMap((ch) =>
    ch.blocks.flatMap((b) => (b.kind === 'diagram' ? [b.diagram] : [])),
  );
}
