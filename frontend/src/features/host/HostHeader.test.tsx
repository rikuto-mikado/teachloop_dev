import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import type { TeacherView } from '@/types/protocol';
import { HostHeader } from './HostHeader';

const makeView = (over: Partial<TeacherView> = {}): TeacherView => ({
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

const setup = (
  over: { status?: TeacherView['status']; inClass?: boolean; demo?: boolean } = {},
) => {
  const status = over.status ?? 'WAITING';
  const inClass = over.inClass ?? (status === 'ANSWERING' || status === 'MATCHED');
  const onCloseRoom = vi.fn();
  const onEnd = vi.fn();
  const onReset = vi.fn();
  render(
    <MemoryRouter>
      <HostHeader
        roomCode="123456"
        view={makeView({ status })}
        connection="open"
        privacy={false}
        busy={null}
        onTogglePrivacy={() => undefined}
        soundOn={true}
        onToggleSound={() => undefined}
        onShowQr={() => undefined}
        onCopyInvite={() => undefined}
        onShowParticipants={() => undefined}
        onToggleLock={() => undefined}
        onCloseRoom={onCloseRoom}
        inClass={inClass}
        demo={over.demo ?? false}
        onEndDemo={() => undefined}
        onEnd={onEnd}
        onReset={onReset}
      />
    </MemoryRouter>,
  );
  return { onCloseRoom, onEnd, onReset };
};

describe('HostHeader', () => {
  it.each(['WAITING', 'ENDED'] as const)(
    '%s: omits the ⋯ menu, shows ThemeSwitch (no LanguageSwitch), and places a standalone 部屋を閉じる button',
    async (status) => {
      const { onCloseRoom } = setup({ status });
      expect(screen.queryByRole('button', { name: 'その他の操作' })).not.toBeInTheDocument();

      // ThemeSwitch opens the 3-choice radio popover.
      const themeBtn = screen.getByRole('button', { name: /表示テーマ/ });
      expect(themeBtn).toBeInTheDocument();
      await userEvent.click(themeBtn);
      const radioGroup = screen.getByRole('radiogroup', { name: '表示テーマ' });
      expect(within(radioGroup).getAllByRole('radio')).toHaveLength(3);
      await userEvent.keyboard('{Escape}');

      // The language is switched on the home page only: never mid-lesson.
      expect(screen.queryByRole('button', { name: /Switch to English/ })).not.toBeInTheDocument();

      // Close room is a standalone button triggering the confirmation handler.
      await userEvent.click(screen.getByRole('button', { name: '部屋を閉じる' }));
      expect(onCloseRoom).toHaveBeenCalledTimes(1);
    },
  );

  it('ANSWERING / MATCHED: keeps ThemeSwitch (no LanguageSwitch) in the header and limits ⋯ menu to room/session management', async () => {
    const { onCloseRoom, onEnd, onReset } = setup({ status: 'MATCHED' });

    // ThemeSwitch stays in the header during class; the language switch is home-only.
    expect(screen.getByRole('button', { name: /表示テーマ/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Switch to English/ })).not.toBeInTheDocument();

    // Open the ⋯ menu: strictly session/room management, no theme or language items.
    await userEvent.click(screen.getByRole('button', { name: 'その他の操作' }));
    const menu = screen.getByRole('menu', { name: 'その他の操作' });
    expect(within(menu).getByRole('menuitem', { name: '授業を終了する' })).toBeInTheDocument();
    expect(
      within(menu).getByRole('menuitem', { name: '待機室（最初）にリセット' }),
    ).toBeInTheDocument();
    expect(within(menu).getByRole('menuitem', { name: '部屋を閉じる' })).toBeInTheDocument();
    expect(within(menu).queryByRole('menuitem', { name: /表示テーマ/ })).not.toBeInTheDocument();
    expect(within(menu).queryByRole('menuitem', { name: /English/ })).not.toBeInTheDocument();

    await userEvent.click(within(menu).getByRole('menuitem', { name: '授業を終了する' }));
    expect(onEnd).toHaveBeenCalledTimes(1);

    await userEvent.click(screen.getByRole('button', { name: 'その他の操作' }));
    await userEvent.click(screen.getByRole('menuitem', { name: '待機室（最初）にリセット' }));
    expect(onReset).toHaveBeenCalledTimes(1);

    await userEvent.click(screen.getByRole('button', { name: 'その他の操作' }));
    await userEvent.click(screen.getByRole('menuitem', { name: '部屋を閉じる' }));
    expect(onCloseRoom).toHaveBeenCalledTimes(1);
  });

  it('sizes the ⋯ trigger like its 32px header neighbours on phones (and never squashes it)', () => {
    setup({ status: 'MATCHED' });
    const trigger = screen.getByRole('button', { name: 'その他の操作' });
    expect(trigger).toHaveClass('size-8', 'sm:size-9', 'lg:size-10', 'shrink-0');
    expect(trigger).not.toHaveClass('size-10');
  });

  it('demo, lobby: the top-right action reads デモを終了', async () => {
    const { onCloseRoom } = setup({ status: 'WAITING', demo: true });
    expect(screen.queryByRole('button', { name: '部屋を閉じる' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'デモを終了' }));
    expect(onCloseRoom).toHaveBeenCalledTimes(1);
  });

  it('demo, in class: the ⋯ menu ends the demo by name', async () => {
    const { onCloseRoom } = setup({ status: 'MATCHED', demo: true });
    await userEvent.click(screen.getByRole('button', { name: 'その他の操作' }));
    const menu = screen.getByRole('menu', { name: 'その他の操作' });
    expect(within(menu).queryByRole('menuitem', { name: '部屋を閉じる' })).not.toBeInTheDocument();
    await userEvent.click(within(menu).getByRole('menuitem', { name: 'デモを終了' }));
    expect(onCloseRoom).toHaveBeenCalledTimes(1);
  });
});
