import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { GroupView } from '@/types/protocol';
import { HelpCalls } from './HelpCalls';

const call = (groupNo: number, at: number): GroupView => ({
  groupNo,
  groupType: 'teach_pair',
  done: false,
  checkedCount: 0,
  memberCount: 1,
  members: [
    {
      name: `n${groupNo}`,
      role: 'teach',
      checked: false,
      recheck: null,
      squad: 'off',
      visitingGroupNo: null,
    },
  ],
  messageCount: 0,
  helpCalledAt: at,
  peerHelp: null,
});

const setup = (calls: GroupView[], compact = false, enabled = true) => {
  const onResolve = vi.fn();
  const onToggle = vi.fn();
  const result = render(
    <HelpCalls
      compact={compact}
      calls={calls}
      serverNow={10_000}
      busyGroup={null}
      offline={false}
      onResolve={onResolve}
      onJump={() => undefined}
      enabled={enabled}
      onToggle={onToggle}
      toggleBusy={false}
    />,
  );
  return { onResolve, onToggle, container: result.container };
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
    const { onResolve } = setup([1, 2, 3, 4, 5, 6].map((n) => call(n, n)));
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

  it('compact mode: collapses to a calm single-line bar when 0 calls are open', () => {
    setup([], true);
    expect(screen.getByText('先生をよぶ')).toBeInTheDocument();
    expect(screen.getByText('呼び出しはありません')).toBeInTheDocument();
    expect(screen.queryByText(/生徒が「先生をよぶ」を押すと/)).not.toBeInTheDocument();
    expect(screen.getByLabelText('呼び出し 0件')).toBeInTheDocument();
  });

  it('compact mode: expands to a stable scrollable height when calls are active', () => {
    const { container } = setup(
      [1, 2, 3, 4].map((n) => call(n, n)),
      true,
    );
    expect(container.firstElementChild?.className).toContain('h-64');
    // All waiting calls are directly scrollable inside the card (no extra popover needed).
    for (const n of [1, 2, 3, 4]) {
      expect(screen.getByText(`グループ ${n}`)).toBeInTheDocument();
    }
    expect(screen.queryByRole('button', { name: /ほかに待っている/ })).not.toBeInTheDocument();
  });

  it('pauses calmly when 先生をよぶ is off, and turns back on from its own switch', async () => {
    const { onToggle } = setup([], false, false);
    expect(screen.getAllByText('呼び出しはオフです').length).toBeGreaterThan(0);
    expect(screen.getByText('オンにすると、生徒の呼び出しがここに届きます')).toBeInTheDocument();
    // No count while paused: "0件" would read as "nobody needs me".
    expect(screen.queryByLabelText('呼び出し 0件')).not.toBeInTheDocument();
    const toggle = screen.getByRole('switch', { name: '「先生をよぶ」を使う' });
    expect(toggle).toHaveAttribute('aria-checked', 'false');
    await userEvent.click(toggle);
    expect(onToggle).toHaveBeenCalledWith(true);
  });

  it('compact + off: the one-line bar says so and keeps its switch', async () => {
    const { onToggle } = setup([], true, false);
    expect(screen.getByText('オフ・オンにするとここに届きます')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('switch', { name: '「先生をよぶ」を使う' }));
    expect(onToggle).toHaveBeenCalledWith(true);
  });

  it('marks a call whose group already has an おたすけ隊 helper', () => {
    setup([
      {
        ...call(2, 1),
        peerHelp: { status: 'helping', requestedAt: 1, helperName: 'はな', since: 2 },
      },
      {
        ...call(3, 2),
        peerHelp: { status: 'searching', requestedAt: 2, helperName: null, since: null },
      },
    ]);
    expect(screen.getAllByRole('img', { name: 'はなさん（おたすけ隊）が来ています' })).toHaveLength(
      1,
    );
  });
});
