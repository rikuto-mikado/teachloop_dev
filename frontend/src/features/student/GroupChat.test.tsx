import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import type { ChatMessageView } from '@/types/protocol';
import { GroupChat } from './GroupChat';

const msg = (id: number, over: Partial<ChatMessageView> = {}): ChatMessageView => ({
  id,
  name: 'たろう',
  text: `m${id}`,
  at: 1_000 + id,
  fromTeacher: false,
  fromHelper: false,
  mine: false,
  deleted: false,
  ...over,
});

const noop = () => Promise.resolve(true);

describe('GroupChat', () => {
  it('counts unread messages from others and clears them when opened', async () => {
    const { rerender } = render(
      <GroupChat messages={[]} groupLabel="グループ 1" disabled={false} onSend={noop} />,
    );
    rerender(
      <GroupChat
        messages={[msg(1), msg(2, { mine: true }), msg(3, { fromTeacher: true, name: '先生' })]}
        groupLabel="グループ 1"
        disabled={false}
        onSend={noop}
      />,
    );
    const entry = screen.getByRole('button', { name: /グループチャット（未読 2件）/ });
    expect(entry).toHaveTextContent('先生：m3');

    await userEvent.click(entry);
    expect(screen.getByRole('dialog')).toHaveTextContent('このチャットは先生も見ることができます');
    await userEvent.keyboard('{Escape}');
    expect(screen.getByRole('button', { name: /^グループチャット$/ })).toBeInTheDocument();
  });

  it('hides when chat is off, but an open sheet turns read-only instead of vanishing', async () => {
    const { rerender } = render(
      <GroupChat messages={[msg(1)]} groupLabel="グループ 1" disabled={false} onSend={noop} />,
    );
    await userEvent.click(screen.getByRole('button', { name: /グループチャット/ }));
    rerender(<GroupChat messages={null} groupLabel="グループ 1" disabled={false} onSend={noop} />);
    expect(screen.getByRole('dialog')).toHaveTextContent('先生がチャットをオフにしました。');
    expect(screen.getByRole('dialog')).toHaveTextContent('m1');
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();

    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('button', { name: /グループチャット/ })).not.toBeInTheDocument();
  });
});
