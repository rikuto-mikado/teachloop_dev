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

const setup = (v: TeacherView) => {
  const act = vi.fn(() => Promise.resolve(true));
  const utils = render(
    <ControlBar view={v} busy={null} offline={false} act={act} onOpenPlan={() => undefined} />,
  );
  const rerender = (next: TeacherView) =>
    utils.rerender(
      <ControlBar view={next} busy={null} offline={false} act={act} onOpenPlan={() => undefined} />,
    );
  return Object.assign(act, { rerender });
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
});

describe('ControlBar — question plan', () => {
  it('refreshes an untouched suggestion when the plan changes, never typed text', async () => {
    const act = setup(view({ status: 'WAITING' }));
    const input = screen.getByRole('textbox', { name: /最初の問題名/ });
    expect(input).toHaveValue('');
    act.rerender(
      view({ status: 'WAITING', plan: [{ id: 'a', title: '導入', usedInRound: null }] }),
    );
    expect(input).toHaveValue('導入');

    await userEvent.type(input, '！');
    act.rerender(
      view({ status: 'WAITING', plan: [{ id: 'b', title: '別の問題', usedInRound: null }] }),
    );
    expect(input).toHaveValue('導入！');
  });
});
