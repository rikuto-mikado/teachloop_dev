import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { MatchInfo } from '@/types/protocol';
import { MatchResult } from './MatchResult';

const info = (over: Partial<MatchInfo> = {}): MatchInfo => ({
  groupNo: 2,
  groupType: 'teach_pair',
  myRole: 'teach',
  done: false,
  myChecked: false,
  checkedCount: 0,
  memberCount: 2,
  partners: [{ name: 'そら', role: 'learn', checked: false }],
  chat: null,
  helpCalledAt: null,
  helpOrder: null,
  peerHelp: null,
  squadStandby: 0,
  ...over,
});

const setup = (matchInfo: MatchInfo, recheck = false) => {
  const onCheck = vi.fn();
  render(
    <MatchResult
      title="一次関数"
      info={matchInfo}
      sending={false}
      disabled={false}
      onCheck={onCheck}
      onChatSend={() => Promise.resolve(true)}
      timer={null}
      clockOffset={0}
      onFind={null}
      recheck={recheck ? { value: null, sending: null, onPick: () => Promise.resolve(true) } : null}
      callSending={false}
      onCall={() => undefined}
      helpCallEnabled
      peer={null}
      squad={null}
      onVisitChatSend={() => Promise.resolve(true)}
    />,
  );
  return onCheck;
};

describe('MatchResult — 教え合い完了 is unanimous', () => {
  it('shows that everyone taps it, and checks off my part', async () => {
    const onCheck = setup(info());
    expect(screen.getByText('完了チェック 0 / 2人')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'まだ' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /教え合い完了！/ }));
    expect(onCheck).toHaveBeenLastCalledWith(true);
  });

  it('shows a partner who already checked off', () => {
    setup(info({ checkedCount: 1, partners: [{ name: 'そら', role: 'learn', checked: true }] }));
    expect(screen.getByRole('img', { name: 'チェック済み' })).toBeInTheDocument();
    expect(screen.getByText('完了チェック 1 / 2人')).toBeInTheDocument();
  });

  it('waits for partners after my check-off, with a way to undo', async () => {
    const onCheck = setup(info({ myChecked: true, checkedCount: 1 }), true);
    expect(screen.getByText('チェックしたよ！')).toBeInTheDocument();
    expect(screen.getByText('あと1人がおしたら、グループみんなで完了！')).toBeInTheDocument();
    // もう一回チェック waits for the whole group.
    expect(screen.queryByText('教え合いのあと、どうなった？')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /教え合い完了！/ })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'チェックを取り消す' }));
    expect(onCheck).toHaveBeenLastCalledWith(false);
  });

  it('finishes once everyone checked off, then asks もう一回チェック', () => {
    setup(
      info({
        done: true,
        myChecked: true,
        checkedCount: 2,
        partners: [{ name: 'そら', role: 'learn', checked: true }],
      }),
      true,
    );
    expect(screen.getByText('完了を先生に伝えたよ！')).toBeInTheDocument();
    expect(screen.getByText('教え合いのあと、どうなった？')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'チェックを取り消す' })).not.toBeInTheDocument();
  });

  it('lets a class-wide group member finish on their own, showing the class', () => {
    setup(
      info({
        groupType: 'all_help',
        myRole: 'learn',
        myChecked: true,
        checkedCount: 3,
        memberCount: 7,
        partners: [],
      }),
      true,
    );
    expect(screen.getByText('完了を先生に伝えたよ！')).toBeInTheDocument();
    expect(screen.getByText('クラスのみんな：3 / 7人が完了')).toBeInTheDocument();
    expect(screen.getByText('教え合いのあと、どうなった？')).toBeInTheDocument();
  });
});
