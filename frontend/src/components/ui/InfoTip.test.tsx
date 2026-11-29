import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { InfoTip } from './InfoTip';

describe('InfoTip', () => {
  it('opens a floating note outside the layout and closes on Esc or an outside click', async () => {
    const { container } = render(
      <div>
        <InfoTip label="チャット：くわしい説明">先生はすべてのチャットを見守れます。</InfoTip>
        <button type="button">outside</button>
      </div>,
    );
    const trigger = screen.getByRole('button', { name: 'チャット：くわしい説明' });
    await userEvent.click(trigger);
    const note = screen.getByRole('note');
    expect(note).toHaveTextContent('先生はすべてのチャットを見守れます。');
    expect(container.contains(note)).toBe(false); // portal: nothing in the row moves
    expect(trigger).toHaveAttribute('aria-expanded', 'true');

    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('note')).not.toBeInTheDocument());
    expect(trigger).toHaveFocus();

    await userEvent.click(trigger);
    await userEvent.click(screen.getByRole('button', { name: 'outside' }));
    await waitFor(() => expect(screen.queryByRole('note')).not.toBeInTheDocument());
  });
});
