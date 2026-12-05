import type { GuideBlock, GuideChapter } from './copy';

function figuresIn(block: GuideBlock): number {
  if (block.kind === 'figure') return 1;
  if (block.kind === 'row') return block.figures.length;
  return 0;
}

/**
 * The number of the first figure in every block ("図1", "Fig. 1"), counted through the whole
 * guide so print and screen agree. `result[chapter][block]`.
 */
export function figureNumbers(chapters: readonly GuideChapter[]): number[][] {
  let next = 1;
  return chapters.map((chapter) =>
    chapter.blocks.map((block) => {
      const first = next;
      next += figuresIn(block);
      return first;
    }),
  );
}

/** Every screenshot the guide shows, in reading order (each appears once). */
export function shotsUsed(chapters: readonly GuideChapter[]): string[] {
  return chapters.flatMap((chapter) =>
    chapter.blocks.flatMap((block) => {
      if (block.kind === 'figure') return [block.figure.shot];
      if (block.kind === 'row') return block.figures.map((f) => f.shot);
      return [];
    }),
  );
}
