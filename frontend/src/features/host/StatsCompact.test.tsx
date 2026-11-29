import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import type { TeacherView } from '@/types/protocol';
import { StatsCompact } from './StatsCompact';

const view = {
  totalJoined: 4,
  totalAnswered: 3,
  okNames: ['はな'],
  unsureNames: [],
  helpNames: ['そら', 'れん'],
  unansweredNames: ['ゆい'],
} as unknown as TeacherView;

describe('StatsCompact', () => {
  it('shows counts and opens the names of one choice in a floating list', async () => {
    render(<StatsCompact view={view} />);
    const help = screen.getByRole('button', { name: /教えて\s*2\s*人/ });
    expect(help).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(help);
    const panel = screen.getByRole('dialog', { name: '教えてほしい：2人' });
    expect(panel).toHaveTextContent('そら');
    expect(panel).toHaveTextContent('れん');
    await userEvent.keyboard('{Escape}');
    expect(help).toHaveFocus();
  });
});
