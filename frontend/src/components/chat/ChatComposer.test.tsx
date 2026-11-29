import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ChatComposer } from './ChatComposer';

describe('ChatComposer', () => {
  it('sends on Enter and clears the input', async () => {
    const onSend = vi.fn(() => Promise.resolve(true));
    render(<ChatComposer onSend={onSend} />);
    const input = screen.getByRole('textbox');
    await userEvent.type(input, 'こんにちは{Enter}');
    expect(onSend).toHaveBeenCalledWith('こんにちは');
    expect(input).toHaveValue('');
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

  it('keeps the text when sending fails', async () => {
    const onSend = vi.fn(() => Promise.resolve(false));
    render(<ChatComposer onSend={onSend} />);
    const input = screen.getByRole('textbox');
    await userEvent.type(input, 'hi{Enter}');
    expect(input).toHaveValue('hi');
  });

  it('sends quick phrases in one tap without touching the draft', async () => {
    const onSend = vi.fn(() => Promise.resolve(true));
    render(
      <ChatComposer onSend={onSend} quickPhrases={[{ glyph: 'thumbsUp', text: 'わかった！' }]} />,
    );
    await userEvent.type(screen.getByRole('textbox'), '下書き');
    await userEvent.click(screen.getByRole('button', { name: 'わかった！' }));
    expect(onSend).toHaveBeenCalledWith('わかった！');
    expect(screen.getByRole('textbox')).toHaveValue('下書き');
  });

  it('ignores blank messages', async () => {
    const onSend = vi.fn(() => Promise.resolve(true));
    render(<ChatComposer onSend={onSend} />);
    await userEvent.type(screen.getByRole('textbox'), '   {Enter}');
    expect(onSend).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: '送信' })).toBeDisabled();
  });
});
