import { describe, expect, it } from 'vitest';
import { groupMark } from './groupMark';

describe('groupMark', () => {
  it('gives each group a letter and a named color', () => {
    expect(groupMark(1)).toMatchObject({ letter: 'A', color: 'red', label: 'あかのA' });
    expect(groupMark(2)).toMatchObject({ letter: 'B', color: 'blue' });
    expect(groupMark(9)).toMatchObject({ letter: 'I', color: 'red' });
  });

  it('keeps letters unique for every possible group of a 50-seat room', () => {
    const letters = Array.from({ length: 30 }, (_, i) => groupMark(i + 1).letter);
    expect(new Set(letters).size).toBe(30);
    expect(groupMark(27).letter).toBe('A2');
  });
});
