import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { GroupView } from '@/types/protocol';
import { HelpCalls } from './HelpCalls';

const call = (groupNo: number, at: number): GroupView => ({
  groupNo,
  groupType: 'teach_pair',
  done: false,
  members: [{ name: `n${groupNo}`, role: 'teach', recheck: null }],
  messageCount: 0,
  helpCalledAt: at,
});

const setup = (calls: GroupView[]) => {
  const onResolve = vi.fn();
  render(
    <HelpCalls
      calls={calls}
      serverNow={10_000}
      busyGroup={null}
      offline={false}
      onResolve={onResolve}
      onJump={() => undefined}
    />,
  );
  return onResolve;
};

describe('HelpCalls', () => {
  it('is there even when nobody calls (nothing jumps later)', () => {
    setup([]);
    expect(screen.getByText('呼び出しはありません')).toBeInTheDocument();
  });

  it('lists every call as a row while they fit', () => {
    setup([call(7, 1), call(1, 2)]);
    expect(screen.getByText('つぎはここ')).toBeInTheDocument();
    for (const n of [7, 1]) expect(screen.getByText(`グループ ${n}`)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /ほかに待っている/ })).not.toBeInTheDocument();
  });

  it('folds only what does not fit into 「ほかに N グループ」, keeping the order', async () => {
    const onResolve = setup([1, 2, 3, 4, 5, 6].map((n) => call(n, n)));
    // Room for one row under the hero (jsdom has no layout: the minimum), so that slot
    // holds the other five.
    expect(screen.getByText('グループ 1')).toBeInTheDocument();
    expect(screen.queryByText('グループ 2')).not.toBeInTheDocument();
    const more = screen.getByRole('button', { name: /ほかに待っている/ });
    expect(more).toHaveTextContent('ほかに 5 グループ');
    await userEvent.click(more);
    const list = screen.getByRole('dialog', { name: 'このあと回るグループ' });
    expect(within(list).getByText('2')).toBeInTheDocument(); // places continue: 2番目…
    await userEvent.click(
      within(list).getByRole('button', { name: 'グループ 6の呼び出しを対応済みにする' }),
    );
    expect(onResolve).toHaveBeenCalledWith(6);
  });
});
