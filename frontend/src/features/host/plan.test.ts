import { describe, expect, it } from 'vitest';
import { newPlanItemId, splitPastedTitles, upcoming } from './plan';

describe('plan helpers', () => {
  it('splits pasted lists and strips bullets and numbering', () => {
    expect(
      splitPastedTitles(
        '1. 一次関数\r\n2) 二次関数\n\n・連立方程式\n- 図形\n（3）確率\n第5問 まとめ',
      ),
    ).toEqual(['一次関数', '二次関数', '連立方程式', '図形', '確率', '第5問 まとめ']);
  });

  it('generates ids the server accepts', () => {
    const id = newPlanItemId();
    expect(id).toMatch(/^[A-Za-z0-9_-]{1,32}$/);
    expect(newPlanItemId()).not.toBe(id);
  });

  it('lists questions that have not been asked yet', () => {
    expect(
      upcoming([
        { id: 'a', title: 'A', usedInRound: 1 },
        { id: 'b', title: 'B', usedInRound: null },
      ]).map((p) => p.id),
    ).toEqual(['b']);
  });
});
