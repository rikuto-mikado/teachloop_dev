import { describe, expect, it } from 'vitest';
import {
  htmlToText,
  insertedText,
  newPlanItemId,
  splitPastedTitles,
  titlesFromClipboard,
  toSingleLine,
  upcoming,
} from './plan';

describe('plan helpers', () => {
  it('splits pasted lists and strips bullets and numbering', () => {
    expect(
      splitPastedTitles(
        '1. 一次関数\r\n2) 二次関数\n\n・連立方程式\n- 図形\n（3）確率\n第5問 まとめ',
      ),
    ).toEqual(['一次関数', '二次関数', '連立方程式', '図形', '確率', '第5問 まとめ']);
  });

  it('splits on soft line breaks from documents, PDFs and notes apps', () => {
    expect(splitPastedTitles('一次関数\u2028二次関数\u2029図形\vグラフ\f確率\u0085統計')).toEqual([
      '一次関数',
      '二次関数',
      '図形',
      'グラフ',
      '確率',
      '統計',
    ]);
  });

  it('strips more bullet and numbering styles', () => {
    expect(splitPastedTitles('① 比例\n② 反比例\n■ 関数\n▪ グラフ\n10. まとめ\n3、 確率')).toEqual([
      '比例',
      '反比例',
      '関数',
      'グラフ',
      'まとめ',
      '確率',
    ]);
  });

  it('reads one line per block from clipboard HTML', () => {
    expect(
      splitPastedTitles(
        htmlToText(
          '<meta charset="utf-8"><ul>\n  <li>一次関数</li>\n  <li>二次<b>関数</b></li>\n</ul><p>図形</p>グラフ<br>確率<script>alert(1)</script>',
        ),
      ),
    ).toEqual(['一次関数', '二次関数', '図形', 'グラフ', '確率']);
  });

  it('falls back to the HTML flavour only when the plain text is one line', () => {
    expect(titlesFromClipboard('A\nB', '<p>X</p><p>Y</p><p>Z</p>')).toEqual(['A', 'B']);
    expect(titlesFromClipboard('A B', '<ol><li>A</li><li>B</li></ol>')).toEqual(['A', 'B']);
    expect(titlesFromClipboard('一次関数', '<span>一次関数</span>')).toEqual(['一次関数']);
    expect(titlesFromClipboard('一次関数', '')).toEqual(['一次関数']);
  });

  it('finds the text one edit inserted', () => {
    expect(insertedText('第1問 ', '第1問 A\nB')).toBe('A\nB');
    expect(insertedText('ab', 'aX\nYb')).toBe('X\nY');
    expect(insertedText('', 'A\nB')).toBe('A\nB');
    expect(insertedText('abc', 'abc\n')).toBe('\n');
    expect(insertedText('aa', 'aa\naa')).toBe('\naa');
  });

  it('flattens every kind of line break into a space', () => {
    expect(toSingleLine('a\r\nb\u2028c\nd')).toBe('a b c d');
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
