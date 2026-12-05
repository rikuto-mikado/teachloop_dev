import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { FeedbackProvider } from '@/components/ui/FeedbackProvider';
import type { PeerHelpView, SquadView } from '@/types/protocol';
import { Ended } from './Ended';
import { PeerCall } from './PeerCall';
import { SquadOfferPrompt, SquadPanel } from './Squad';

const actions = () => ({
  sending: null,
  disabled: false,
  onJoin: vi.fn(),
  onRespond: vi.fn(),
  onFinish: vi.fn(),
});

const squad = (over: Partial<SquadView> = {}): SquadView => ({
  status: 'off',
  missed: false,
  offer: null,
  visit: null,
  ...over,
});

describe('PeerCall (おたすけ隊をよぶ)', () => {
  const peer = (over: Partial<PeerHelpView>): PeerHelpView => ({
    status: 'searching',
    requestedAt: 1,
    helperName: null,
    since: null,
    ...over,
  });

  it('asks, then shows each server state with the right way out', async () => {
    const onCall = vi.fn();
    const props = { standby: 2, teacherCallable: true, sending: false, disabled: false, onCall };
    const { rerender } = render(<PeerCall peer={null} {...props} />);
    expect(screen.getByText('いま待機中のおたすけ隊：2人')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /おたすけ隊をよぶ/ }));
    expect(onCall).toHaveBeenLastCalledWith(true);

    rerender(<PeerCall peer={peer({})} {...props} />);
    expect(await screen.findByText('おたすけ隊に声をかけています')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'おたすけ隊をよぶのを取り消す' }));
    expect(onCall).toHaveBeenLastCalledWith(false);

    // Nobody free: said plainly, and the teacher is pointed to as the other way.
    rerender(<PeerCall peer={peer({ status: 'waiting' })} {...props} />);
    expect(await screen.findByText('いま手があいているおたすけ隊がいません')).toBeInTheDocument();
    expect(screen.getByText('こまったら「先生をよぶ」もできるよ')).toBeInTheDocument();

    rerender(
      <PeerCall peer={peer({ status: 'helping', helperName: 'はな', since: 5 })} {...props} />,
    );
    expect(await screen.findByText('はなさんが来てくれるよ！')).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole('button', { name: 'おたすけを終わりにする（ありがとう）' }),
    );
    expect(onCall).toHaveBeenLastCalledWith(false);
  });

  it('does not point to the teacher when 先生をよぶ is off', () => {
    render(
      <PeerCall
        peer={peer({ status: 'waiting' })}
        standby={0}
        teacherCallable={false}
        sending={false}
        disabled={false}
        onCall={() => undefined}
      />,
    );
    expect(screen.queryByText('こまったら「先生をよぶ」もできるよ')).not.toBeInTheDocument();
  });
});

describe('SquadPanel (おたすけ隊)', () => {
  it('invites a student whose group is done, and says when an offer ran out', async () => {
    const a = actions();
    const { rerender } = render(
      <SquadPanel squad={squad()} helpedCount={0} visitChat={null} {...a} />,
    );
    expect(screen.getByText('おたすけ隊になる？')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'おたすけ隊になる' }));
    expect(a.onJoin).toHaveBeenLastCalledWith(true);

    rerender(
      <SquadPanel squad={squad({ missed: true })} helpedCount={1} visitChat={null} {...a} />,
    );
    expect(
      screen.getByText('さっきの声かけは時間切れになったよ。もう一度なる？'),
    ).toBeInTheDocument();
  });

  it('waits on standby and can leave', async () => {
    const a = actions();
    render(
      <SquadPanel squad={squad({ status: 'standby' })} helpedCount={0} visitChat={null} {...a} />,
    );
    expect(screen.getByText('おたすけ隊で待機中')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'おたすけ隊をやめる' }));
    expect(a.onJoin).toHaveBeenLastCalledWith(false);
  });

  it('shows the visited group (mark, number, members) and finishes the visit', async () => {
    const a = actions();
    render(
      <SquadPanel
        squad={squad({
          status: 'helping',
          visit: {
            groupNo: 3,
            groupType: 'teach_pair',
            since: 1,
            members: [
              { name: 'そら', role: 'teach' },
              { name: 'りく', role: 'learn' },
            ],
            chat: [],
          },
        })}
        helpedCount={1}
        visitChat={<p>visit chat</p>}
        {...a}
      />,
    );
    expect(screen.getByText('グループ 3 をおたすけ中')).toBeInTheDocument();
    expect(screen.getByText(/そら/)).toBeInTheDocument();
    expect(screen.getByText(/りく/)).toBeInTheDocument();
    expect(screen.getByText('visit chat')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /おたすけ完了/ }));
    expect(a.onFinish).toHaveBeenCalledOnce();
  });
});

describe('SquadOfferPrompt', () => {
  it('takes focus, counts down, and answers for the offered group', async () => {
    const a = actions();
    const offer = {
      groupNo: 4,
      groupType: 'teach_pair' as const,
      expiresAt: Date.now() + 15_000,
      durationSec: 15,
    };
    const { rerender } = render(<SquadOfferPrompt offer={offer} clockOffset={0} {...a} />);
    const dialog = screen.getByRole('alertdialog');
    expect(dialog).toHaveTextContent('おたすけの声がかかったよ！');
    expect(dialog).toHaveTextContent('グループ 4');
    expect(screen.getByRole('button', { name: '行く！' })).toHaveFocus();
    expect(screen.getByLabelText(/返事の時間はのこり1[45]秒/)).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: '今はむり' }));
    expect(a.onRespond).toHaveBeenLastCalledWith(4, false);
    await userEvent.click(screen.getByRole('button', { name: '行く！' }));
    expect(a.onRespond).toHaveBeenLastCalledWith(4, true);

    // Answered, withdrawn or run out: the server drops the offer and the prompt goes.
    rerender(<SquadOfferPrompt offer={null} clockOffset={0} {...a} />);
    await vi.waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());
  });
});

describe('Ended (おたすけ celebration)', () => {
  const ended = (helpedCount: number) =>
    render(
      <FeedbackProvider>
        <Ended
          helpedCount={helpedCount}
          finalRecheck={null}
          onRename={() => undefined}
          record={[]}
          name="はな"
          roomCode="123456"
        />
      </FeedbackProvider>,
    );

  it('celebrates the groups a student helped today', () => {
    ended(2);
    expect(screen.getByText('おたすけ 2回')).toBeInTheDocument();
    expect(screen.getByText('2つのグループを助けたね。ありがとう！')).toBeInTheDocument();
  });

  it('says nothing about it when the student did not help', () => {
    ended(0);
    expect(screen.queryByText(/おたすけ/)).not.toBeInTheDocument();
  });
});
