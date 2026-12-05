import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { FeedbackContext, type FeedbackApi } from '@/components/ui/feedback-context';
import { PLAN_MAX_ITEMS, type PlanItem } from '@/types/protocol';
import { PlanEditor } from './PlanEditor';

const setup = (plan: PlanItem[] = []) => {
  const feedback: FeedbackApi = {
    confirm: vi.fn(() => Promise.resolve(true)),
    toast: vi.fn(),
  };
  const onSave = vi.fn(() => Promise.resolve(true));
  render(
    <FeedbackContext.Provider value={feedback}>
      <PlanEditor open plan={plan} onClose={() => undefined} onSave={onSave} />
    </FeedbackContext.Provider>,
  );
  const box = screen.getByRole('textbox', { name: '問題名を入力して Enter' });
  const titles = () =>
    within(screen.getByRole('list', { name: '問題リスト' }))
      .queryAllByRole('textbox')
      .map((el) => (el as HTMLInputElement).value);
  return { box, titles, toast: feedback.toast, onSave };
};

/** A paste event carrying the given clipboard flavours. */
const paste = (el: HTMLElement, data: Record<string, string>) =>
  fireEvent.paste(el, { clipboardData: { getData: (type: string) => data[type] ?? '' } });

describe('PlanEditor add box', () => {
  it('is a one-row textarea that adds on Enter and keeps a single line', async () => {
    const { box, titles } = setup();
    expect(box.tagName).toBe('TEXTAREA');
    expect(box).toHaveAttribute('rows', '1');
    await userEvent.type(box, '一次関数{Enter}');
    expect(titles()).toEqual(['一次関数']);
    expect(box).toHaveValue('');
    await userEvent.type(box, '二次関数{Shift>}{Enter}{/Shift}');
    expect(titles()).toEqual(['一次関数', '二次関数']);
  });

  it('does not submit on the Enter that confirms an IME conversion', () => {
    const { box, titles } = setup();
    fireEvent.change(box, { target: { value: 'いちじかんすう' } });
    fireEvent.keyDown(box, { key: 'Enter', keyCode: 229 });
    fireEvent.keyDown(box, { key: 'Enter', isComposing: true });
    expect(titles()).toEqual([]);
    expect(box).toHaveValue('いちじかんすう');
  });

  it('splits a plain-text paste into one question per line, bullets stripped', () => {
    const { box, titles, toast } = setup();
    paste(box, { 'text/plain': '1. 一次関数\r\n2. 二次関数\n・図形' });
    expect(titles()).toEqual(['一次関数', '二次関数', '図形']);
    expect(toast).toHaveBeenCalledWith('3問を追加しました', 'success');
  });

  it('splits soft line breaks (U+2028 / U+2029 / vertical tab)', () => {
    const { box, titles } = setup();
    paste(box, { 'text/plain': '比例 反比例 関数\vグラフ' });
    expect(titles()).toEqual(['比例', '反比例', '関数', 'グラフ']);
  });

  it('falls back to the text/html list when the plain text lost its breaks', () => {
    const { box, titles } = setup();
    paste(box, {
      'text/plain': '一次関数 二次関数 図形',
      'text/html': '<ul><li>一次関数</li><li>二次関数</li><li>図形</li></ul>',
    });
    expect(titles()).toEqual(['一次関数', '二次関数', '図形']);
  });

  it('falls back to the legacy "text" flavour', () => {
    const { box, titles } = setup();
    paste(box, { text: 'A\nB' });
    expect(titles()).toEqual(['A', 'B']);
  });

  it('keeps half-typed text in the box when a list is pasted', () => {
    const { box, titles } = setup();
    fireEvent.change(box, { target: { value: '第1問：' } });
    paste(box, { 'text/plain': 'A\nB' });
    expect(titles()).toEqual(['A', 'B']);
    expect(box).toHaveValue('第1問：');
  });

  it('splits multi-line insertions that fire no paste event (phone clipboard bars)', () => {
    const { box, titles } = setup();
    fireEvent.change(box, { target: { value: 'メモ' } });
    fireEvent.change(box, { target: { value: 'メモ・一次関数\n・二次関数' } });
    expect(titles()).toEqual(['一次関数', '二次関数']);
    expect(box).toHaveValue('メモ');
  });

  it('treats a lone line break from a soft keyboard as Enter', () => {
    const { box, titles } = setup();
    fireEvent.change(box, { target: { value: '確率' } });
    fireEvent.change(box, { target: { value: '確率\n' } });
    expect(titles()).toEqual(['確率']);
    expect(box).toHaveValue('');
  });

  it('caps a single line at the title limit', () => {
    const { box } = setup();
    fireEvent.change(box, { target: { value: 'あ'.repeat(60) } });
    expect((box as HTMLTextAreaElement).value).toHaveLength(40);
  });

  it('adds only up to the list limit and says the rest were left out', () => {
    const plan = Array.from({ length: PLAN_MAX_ITEMS - 1 }, (_, i) => ({
      id: `q${i}`,
      title: `Q${i}`,
      usedInRound: null,
    }));
    const { box, titles, toast } = setup(plan);
    paste(box, { 'text/plain': 'X\nY\nZ' });
    expect(titles()).toHaveLength(PLAN_MAX_ITEMS);
    expect(titles().at(-1)).toBe('X');
    expect(toast).toHaveBeenCalledWith(
      `1問を追加しました。リストは${PLAN_MAX_ITEMS}問までなので、残りは入りませんでした`,
      'error',
    );
    expect(box).toBeDisabled();
  });
});
