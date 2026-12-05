import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { GroupView, TeacherView } from '@/types/protocol';
import { ClassBar } from './ClassBar';

const view = (over: Partial<TeacherView> = {}): TeacherView => ({
  roomCode: '123456',
  round: 1,
  status: 'MATCHED',
  title: '一次関数',
  isLocked: false,
  chatEnabled: false,
  participantCount: 4,
  maxParticipants: 50,
  participants: [],
  totalJoined: 4,
  totalAnswered: 4,
  okNames: [],
  unsureNames: [],
  helpNames: [],
  unansweredNames: [],
  groups: [],
  doneGroups: 0,
  summary: null,
  plan: [],
  groupSize: null,
  avoidRepeat: false,
  recheckEnabled: false,
  helpCallEnabled: true,
  helperSquadEnabled: false,
  soundEnabled: true,
  timerSettings: { autoStart: false, seconds: 180 },
  timer: null,
  watchedChat: null,
  ...over,
});

const group = (groupNo: number, done = false): GroupView => ({
  groupNo,
  groupType: 'teach_pair',
  done,
  checkedCount: done ? 2 : 0,
  memberCount: 2,
  members: [
    {
      name: `t${groupNo}`,
      role: 'teach',
      checked: done,
      recheck: null,
      squad: 'off',
      visitingGroupNo: null,
    },
    {
      name: `l${groupNo}`,
      role: 'learn',
      checked: done,
      recheck: null,
      squad: 'off',
      visitingGroupNo: null,
    },
  ],
  messageCount: 0,
  helpCalledAt: null,
  peerHelp: null,
});

const timer = {
  onStart: () => undefined,
  onExtend: () => undefined,
  onStop: () => undefined,
  onSettings: () => undefined,
};

const setup = (v: TeacherView, locked = false) => {
  const act = vi.fn(() => Promise.resolve(true));
  render(
    <ClassBar
      view={v}
      busy={null}
      offline={false}
      act={act}
      clockOffset={0}
      callCount={0}
      onJumpToCalls={() => undefined}
      onOpenPlan={() => undefined}
      locked={locked}
      timer={timer}
    />,
  );
  return act;
};

const plan = [
  { id: 'q1', title: '一次関数', usedInRound: 1 },
  { id: 'q2', title: '二次関数', usedInRound: null },
  { id: 'q3', title: '連立方程式', usedInRound: null },
];

const openNext = async () => {
  await userEvent.click(screen.getByRole('button', { name: '次の問題へ' }));
  return screen.getByRole('dialog', { name: /次の問題（第2問）/ });
};

describe('ClassBar — answering', () => {
  it('needs no title and matches straight away', async () => {
    const act = setup(view({ status: 'ANSWERING', totalAnswered: 2, totalJoined: 2 }));
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /マッチング開始/ }));
    expect(act).toHaveBeenCalledWith({ type: 'host.match' }, undefined);
  });

  it('cannot match before the first answer', () => {
    setup(view({ status: 'ANSWERING', totalAnswered: 0 }));
    expect(screen.getByRole('button', { name: /マッチング開始/ })).toBeDisabled();
  });
});

describe('ClassBar — next question', () => {
  it('confirms the next title in a dialog, with the 「第N問」 shortcut', async () => {
    const act = setup(view({ round: 2, title: '問題2' }));
    await userEvent.click(screen.getByRole('button', { name: '次の問題へ' }));
    const dialog = screen.getByRole('dialog', { name: /次の問題（第3問）/ });
    await userEvent.click(within(dialog).getByRole('button', { name: '「第3問」にする' }));
    expect(within(dialog).getByRole('textbox', { name: /次の問題名（第3問）/ })).toHaveValue(
      '第3問',
    );
    await userEvent.click(within(dialog).getByRole('button', { name: /第3問をはじめる/ }));
    expect(act).toHaveBeenCalledWith({ type: 'host.next_round', title: '第3問' });
  });

  it('does not start without a title and explains why', async () => {
    const act = setup(view());
    const dialog = await openNext();
    await userEvent.click(within(dialog).getByRole('button', { name: /第2問をはじめる/ }));
    expect(act).not.toHaveBeenCalled();
    expect(within(dialog).getByRole('alert')).toHaveTextContent('問題名を入力してください。');
  });

  it('fills in the next planned question and marks it as asked', async () => {
    const act = setup(view({ plan }));
    // The bar previews it, so the teacher knows what comes next without opening anything.
    expect(screen.getByText('次の問題：二次関数')).toBeInTheDocument();
    const dialog = await openNext();
    expect(within(dialog).getByRole('textbox', { name: /次の問題名/ })).toHaveValue('二次関数');
    expect(within(dialog).getByText('問題リストの問題')).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: /第2問をはじめる/ }));
    expect(act).toHaveBeenCalledWith({
      type: 'host.next_round',
      title: '二次関数',
      planItemId: 'q2',
    });
  });

  it('keeps the link when the teacher edits the planned title', async () => {
    const act = setup(view({ plan }));
    const dialog = await openNext();
    await userEvent.type(within(dialog).getByRole('textbox', { name: /次の問題名/ }), '（応用）');
    await userEvent.click(within(dialog).getByRole('button', { name: /第2問をはじめる/ }));
    expect(act).toHaveBeenCalledWith({
      type: 'host.next_round',
      title: '二次関数(応用)', // NFKC, like the server
      planItemId: 'q2',
    });
  });

  it('can pick another planned question, or type a free one', async () => {
    const act = setup(view({ plan }));
    const dialog = await openNext();
    const input = within(dialog).getByRole('textbox', { name: /次の問題名/ });
    await userEvent.clear(input);
    await userEvent.click(within(dialog).getByRole('button', { name: '連立方程式' }));
    expect(input).toHaveValue('連立方程式');
    await userEvent.clear(input);
    await userEvent.type(input, '小テスト');
    await userEvent.click(within(dialog).getByRole('button', { name: /第2問をはじめる/ }));
    expect(act).toHaveBeenLastCalledWith({ type: 'host.next_round', title: '小テスト' });
  });

  it('offers ending the lesson instead (with the usual confirmation)', async () => {
    const act = setup(view());
    const dialog = await openNext();
    await userEvent.click(within(dialog).getByRole('button', { name: /授業を終了して/ }));
    const [action, options] = act.mock.calls[0] as unknown as [
      unknown,
      { confirm?: { title: string } },
    ];
    expect(action).toEqual({ type: 'host.end' });
    expect(options.confirm?.title).toBe('今日の授業を終了しますか？');
  });
});

describe('ClassBar — readiness', () => {
  it('stays quiet while most groups are still teaching', () => {
    setup(view({ groups: [group(1, true), group(2), group(3)], doneGroups: 1 }));
    expect(screen.queryByText(/そろそろ次の問題へ/)).not.toBeInTheDocument();
    expect(screen.getByLabelText('教え合い完了 1 / 3グループ')).toBeInTheDocument();
  });

  it('lights up when 80 % of the groups are done', () => {
    const groups = [1, 2, 3, 4, 5].map((n) => group(n, n <= 4));
    setup(view({ groups, doneGroups: 4 }));
    expect(
      screen.getByText('5グループ中4グループが終わりました。そろそろ次の問題へ。'),
    ).toBeVisible();
  });

  it('says so when every group is done', () => {
    setup(view({ groups: [group(1, true), group(2, true)], doneGroups: 2 }));
    expect(screen.getByText(/すべてのグループが教え合いを終えました/)).toBeInTheDocument();
  });

  it('demo: after the last question the action ends the lesson', async () => {
    const act = setup(view({ plan: [{ id: 'd1', title: '一次関数', usedInRound: 1 }] }), true);
    expect(screen.queryByRole('button', { name: '次の問題へ' })).not.toBeInTheDocument();
    // Phone dock: a short label that never clips; the full wording is the tooltip.
    const finish = screen.getByRole('button', { name: '授業を終了' });
    expect(finish).toHaveAttribute('title', '授業を終了してまとめを見る');
    await userEvent.click(finish);
    expect(act).toHaveBeenCalledWith({ type: 'host.end' }, undefined);
  });
});

describe('ClassBar — mobile recheck progress', () => {
  it('shows 「もう一回チェック X / Y人」 in the mobile class bar when enabled and asked > 0', () => {
    const doneGroup: GroupView = {
      groupNo: 1,
      groupType: 'teach_pair',
      done: true,
      checkedCount: 2,
      memberCount: 2,
      members: [
        {
          name: 't1',
          role: 'teach',
          checked: true,
          recheck: 'ok',
          squad: 'off',
          visitingGroupNo: null,
        },
        {
          name: 'l1',
          role: 'learn',
          checked: true,
          recheck: null,
          squad: 'off',
          visitingGroupNo: null,
        },
      ],
      messageCount: 0,
      helpCalledAt: null,
      peerHelp: null,
    };
    setup(
      view({
        recheckEnabled: true,
        helpCallEnabled: true,
        helperSquadEnabled: false,
        groups: [doneGroup, group(2, false)],
        doneGroups: 1,
      }),
    );
    expect(screen.getByText('もう一回チェック 1 / 2人')).toBeInTheDocument();
    expect(
      screen.getByLabelText('教え合いが終わった2人のうち、1人がもう一回チェックに答えました'),
    ).toBeInTheDocument();
  });

  it('hides mobile recheck progress when disabled or when no group has finished yet', () => {
    setup(
      view({
        recheckEnabled: true,
        helpCallEnabled: true,
        helperSquadEnabled: false,
        groups: [group(1, false)],
        doneGroups: 0,
      }),
    );
    expect(screen.queryByText(/もう一回チェック/)).not.toBeInTheDocument();
  });
});
