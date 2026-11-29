import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { TeacherView } from '@/types/protocol';
import { ControlBar } from './ControlBar';

const view = (over: Partial<TeacherView> = {}): TeacherView => ({
  roomCode: '123456',
  round: 1,
  status: 'WAITING',
  title: '第1問',
  isLocked: false,
  chatEnabled: false,
  participantCount: 3,
  maxParticipants: 50,
  participants: [],
  totalJoined: 3,
  totalAnswered: 0,
  okNames: [],
  unsureNames: [],
  helpNames: [],
  unansweredNames: [],
  groups: [],
  doneGroups: 0,
  summary: null,
  watchedChat: null,
  ...over,
});

const setup = (v: TeacherView) => {
  const act = vi.fn(() => Promise.resolve(true));
  render(<ControlBar view={v} busy={null} offline={false} act={act} />);
  return act;
};

describe('ControlBar — required question title', () => {
  it('does not start the lesson without a title and explains why', async () => {
    const act = setup(view());
    const start = screen.getByRole('button', { name: /授業スタート/ });
    expect(start).toHaveAttribute('aria-disabled', 'true');

    await userEvent.click(start);
    expect(act).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent('問題名を入力してください。');
    const input = screen.getByRole('textbox', { name: /最初の問題名/ });
    expect(input).toHaveFocus();
    expect(input).toHaveAttribute('aria-invalid', 'true');
  });

  it('treats whitespace-only titles as empty, also via Enter', async () => {
    const act = setup(view());
    await userEvent.type(screen.getByRole('textbox', { name: /最初の問題名/ }), '   {Enter}');
    expect(act).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toBeInTheDocument();
  });

  it('starts with the typed title and previews it', async () => {
    const act = setup(view());
    await userEvent.type(screen.getByRole('textbox', { name: /最初の問題名/ }), ' 一次関数 ');
    expect(screen.getByText('生徒の画面には「一次関数」と表示されます。')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /授業スタート/ }));
    expect(act).toHaveBeenCalledWith({ type: 'host.start', title: '一次関数' }, undefined);
  });

  it('offers an explicit 「第N問」 shortcut for the next question', async () => {
    const act = setup(view({ status: 'MATCHED', round: 2, title: '問題2' }));
    await userEvent.click(screen.getByRole('button', { name: '「第3問」にする' }));
    expect(screen.getByRole('textbox', { name: /次の問題名（第3問）/ })).toHaveValue('第3問');
    await userEvent.click(screen.getByRole('button', { name: /次の問題へ進む/ }));
    expect(act).toHaveBeenCalledWith({ type: 'host.next_round', title: '第3問' });
  });

  it('needs no title while answering', async () => {
    const act = setup(view({ status: 'ANSWERING', totalAnswered: 2, unansweredNames: [] }));
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /マッチング開始/ }));
    expect(act).toHaveBeenCalledWith({ type: 'host.match' }, undefined);
  });
});
