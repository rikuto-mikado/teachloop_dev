import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ChatComposer } from './ChatComposer';

describe('ChatComposer', () => {
  it('renders an auto-growing 1-row 16px textarea and sends on Enter', async () => {
    const onSend = vi.fn(() => Promise.resolve(true));
    render(<ChatComposer onSend={onSend} />);
    const input = screen.getByRole('textbox');
    expect(input.tagName).toBe('TEXTAREA');
    expect(input).toHaveAttribute('rows', '1');
    expect(input.className).toContain('text-[16px]');

    await userEvent.type(input, 'こんにちは{Enter}');
    expect(onSend).toHaveBeenCalledWith('こんにちは');
    expect(input).toHaveValue('');
    expect(input.style.height).toBe('');
  });

  it('auto-grows up to the ~4-line cap and scrolls beyond it', () => {
    const onSend = vi.fn(() => Promise.resolve(true));
    render(<ChatComposer onSend={onSend} />);
    const input = screen.getByRole('textbox');

    Object.defineProperty(input, 'scrollHeight', { configurable: true, value: 84 });
    fireEvent.change(input, { target: { value: '1行目\n2行目' } });
    expect(input.style.height).toBe('84px');
    expect(input.style.overflowY).toBe('hidden');

    Object.defineProperty(input, 'scrollHeight', { configurable: true, value: 200 });
    fireEvent.change(input, { target: { value: '1\n2\n3\n4\n5\n6' } });
    expect(input.style.height).toBe('120px');
    expect(input.style.overflowY).toBe('auto');

    fireEvent.change(input, { target: { value: '' } });
    expect(input.style.height).toBe('');
    expect(input.style.overflowY).toBe('hidden');
  });

  it('does not send while a Japanese IME is composing', () => {
    const onSend = vi.fn(() => Promise.resolve(true));
    render(<ChatComposer onSend={onSend} />);
    const input = screen.getByRole('textbox');
    fireEvent.change(input, { target: { value: 'わから' } });
    fireEvent.keyDown(input, { key: 'Enter', isComposing: true });
    fireEvent.keyDown(input, { key: 'Enter', keyCode: 229 });
    expect(onSend).not.toHaveBeenCalled();
    expect(input).toHaveValue('わから');
  });

  it('does not send on Shift+Enter', () => {
    const onSend = vi.fn(() => Promise.resolve(true));
    render(<ChatComposer onSend={onSend} />);
    const input = screen.getByRole('textbox');
    fireEvent.change(input, { target: { value: 'hello' } });
    fireEvent.keyDown(input, { key: 'Enter', shiftKey: true });
    expect(onSend).not.toHaveBeenCalled();
  });

  it('keeps the text when sending fails', async () => {
    const onSend = vi.fn(() => Promise.resolve(false));
    render(<ChatComposer onSend={onSend} />);
    const input = screen.getByRole('textbox');
    await userEvent.type(input, 'hi{Enter}');
    expect(input).toHaveValue('hi');
  });

  it('shows quick phrases when empty, hides them while typing, and restores them after sending', async () => {
    const onSend = vi.fn(() => Promise.resolve(true));
    render(
      <ChatComposer onSend={onSend} quickPhrases={[{ glyph: 'thumbsUp', text: 'わかった！' }]} />,
    );
    const chip = screen.getByRole('button', { name: 'わかった！' });
    await userEvent.click(chip);
    expect(onSend).toHaveBeenCalledWith('わかった！');

    const input = screen.getByRole('textbox');
    await userEvent.type(input, '下書き');
    expect(screen.queryByRole('button', { name: 'わかった！' })).not.toBeInTheDocument();

    await userEvent.type(input, '{Enter}');
    expect(onSend).toHaveBeenCalledWith('下書き');
    expect(screen.getByRole('button', { name: 'わかった！' })).toBeInTheDocument();
  });

  it('ignores blank messages', async () => {
    const onSend = vi.fn(() => Promise.resolve(true));
    render(<ChatComposer onSend={onSend} />);
    await userEvent.type(screen.getByRole('textbox'), '   {Enter}');
    expect(onSend).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: '送信' })).toBeDisabled();
  });
});
