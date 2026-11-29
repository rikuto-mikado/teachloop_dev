import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { normalizeDigits } from '@/lib/roomCode';
import { CodeInput } from './CodeInput';

function Harness({ onComplete }: { onComplete: (v: string) => void }) {
  const [value, setValue] = useState('');
  return <CodeInput value={value} onChange={setValue} onComplete={onComplete} label="部屋番号" />;
}

const boxes = () => screen.getAllByRole('textbox');
const box = (i: number): HTMLElement => {
  const el = boxes()[i];
  if (!el) throw new Error(`no box ${i}`);
  return el;
};

describe('CodeInput', () => {
  it('advances focus while typing and completes at 6 digits', async () => {
    const onComplete = vi.fn();
    render(<Harness onComplete={onComplete} />);
    await userEvent.click(box(0));
    await userEvent.keyboard('48291');
    expect(boxes()[5]).toHaveFocus();
    await userEvent.keyboard('0');
    expect(onComplete).toHaveBeenCalledWith('482910');
  });

  it('accepts pasted codes with full-width digits and separators', () => {
    const onComplete = vi.fn();
    render(<Harness onComplete={onComplete} />);
    fireEvent.paste(box(0), { clipboardData: { getData: () => '４８２-９１０' } });
    expect(onComplete).toHaveBeenCalledWith('482910');
    expect(
      boxes()
        .map((b) => (b as HTMLInputElement).value)
        .join(''),
    ).toBe('482910');
  });

  it('moves back on Backspace', async () => {
    render(<Harness onComplete={() => undefined} />);
    await userEvent.click(box(0));
    await userEvent.keyboard('12{Backspace}');
    expect(
      boxes()
        .map((b) => (b as HTMLInputElement).value)
        .join(''),
    ).toBe('1');
    expect(boxes()[1]).toHaveFocus();
  });

  it('normalizes digits', () => {
    expect(normalizeDigits(' １２3-456 ')).toBe('123456');
  });
});
