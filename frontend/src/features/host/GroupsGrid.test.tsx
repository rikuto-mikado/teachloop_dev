import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { GroupView, TeacherView } from '@/types/protocol';
import { GroupsGrid } from './GroupsGrid';

const mockPhone = (phone: boolean) => {
  vi.spyOn(window, 'matchMedia').mockImplementation(
    (query: string): MediaQueryList =>
      ({
        matches: phone ? query.includes('max-width') : false,
        media: query,
        onchange: null,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
        dispatchEvent: () => false,
      }) as unknown as MediaQueryList,
  );
};

afterEach(() => {
  vi.restoreAllMocks();
});

const makeView = (groups: GroupView[], recheckEnabled = true): TeacherView => ({
  roomCode: '123456',
  round: 1,
  status: 'MATCHED',
  title: '一次関数',
  isLocked: false,
  chatEnabled: false,
  participantCount: 6,
  maxParticipants: 50,
  participants: [],
  totalJoined: 6,
  totalAnswered: 6,
  okNames: [],
  unsureNames: [],
  helpNames: [],
  unansweredNames: [],
  groups,
  doneGroups: groups.filter((g) => g.done).length,
  summary: null,
  plan: [],
  groupSize: null,
  avoidRepeat: false,
  recheckEnabled,
  helpCallEnabled: true,
  helperSquadEnabled: false,
  soundEnabled: true,
  timerSettings: { autoStart: false, seconds: 180 },
  timer: null,
  watchedChat: null,
});

const renderGrid = (groups: GroupView[], recheckEnabled = true) =>
  render(
    <GroupsGrid
      view={makeView(groups, recheckEnabled)}
      onOpenChat={() => undefined}
      onToggleChat={() => undefined}
      chatBusy={false}
      offline={false}
      onGroupSize={() => undefined}
      groupSizeBusy={false}
      onToggleAvoidRepeat={() => undefined}
      avoidRepeatBusy={false}
      onToggleSquad={() => undefined}
      squadBusy={false}
      serverNow={10_000}
    />,
  );

describe('GroupsGrid — phone GroupRow inline recheck indicators', () => {
  it('shows inline recheck summary on collapsed done rows and replaces with per-member marks on expand', async () => {
    mockPhone(true);
    const doneGroup: GroupView = {
      groupNo: 1,
      groupType: 'teach_pair',
      done: true,
      checkedCount: 2,
      memberCount: 2,
      members: [
        {
          name: 'はな',
          role: 'teach',
          checked: true,
          recheck: 'ok',
          squad: 'off',
          visitingGroupNo: null,
        },
        {
          name: 'そら',
          role: 'learn',
          checked: true,
          recheck: 'help',
          squad: 'off',
          visitingGroupNo: null,
        },
      ],
      messageCount: 0,
      helpCalledAt: null,
      peerHelp: null,
    };
    const activeGroup: GroupView = {
      groupNo: 2,
      groupType: 'teach_pair',
      done: false,
      checkedCount: 0,
      memberCount: 2,
      members: [
        {
          name: 'れん',
          role: 'teach',
          checked: false,
          recheck: null,
          squad: 'off',
          visitingGroupNo: null,
        },
        {
          name: 'ゆい',
          role: 'learn',
          checked: false,
          recheck: null,
          squad: 'off',
          visitingGroupNo: null,
        },
      ],
      messageCount: 0,
      helpCalledAt: null,
      peerHelp: null,
    };
    renderGrid([doneGroup, activeGroup], true);

    const inlineSummary = screen.getByRole('img', {
      name: 'もう一回チェック：わかった！・まだむずかしい',
    });
    expect(inlineSummary).toBeInTheDocument();

    // Expanding the row reveals per-member marks and hides the collapsed summary to avoid duplication.
    await userEvent.click(screen.getByRole('button', { name: 'グループ 1のメンバーを表示' }));
    expect(
      screen.queryByRole('img', { name: 'もう一回チェック：わかった！・まだむずかしい' }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'もう一回チェック：わかった！' })).toBeInTheDocument();
    expect(
      screen.getByRole('img', { name: 'もう一回チェック：まだむずかしい' }),
    ).toBeInTheDocument();
  });

  it('summarizes recheck counts cleanly for larger (5+) done groups', () => {
    mockPhone(true);
    const bigGroup: GroupView = {
      groupNo: 1,
      groupType: 'teach_pair',
      done: true,
      checkedCount: 5,
      memberCount: 5,
      members: [
        {
          name: 'a',
          role: 'teach',
          checked: true,
          recheck: 'ok',
          squad: 'off',
          visitingGroupNo: null,
        },
        {
          name: 'b',
          role: 'teach',
          checked: true,
          recheck: 'ok',
          squad: 'off',
          visitingGroupNo: null,
        },
        {
          name: 'c',
          role: 'learn',
          checked: true,
          recheck: 'help',
          squad: 'off',
          visitingGroupNo: null,
        },
        {
          name: 'd',
          role: 'learn',
          checked: true,
          recheck: 'unsure',
          squad: 'off',
          visitingGroupNo: null,
        },
        {
          name: 'e',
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
    renderGrid([bigGroup], true);
    const summary = screen.getByRole('img', {
      name: /もう一回チェック：わかった！・わかった！・まだむずかしい・だいたいOK・まだ答えていません/,
    });
    expect(summary).toHaveTextContent('1');
    expect(summary).toHaveTextContent('2');
  });
});

describe('GroupsGrid — 教え合い完了 progress (unanimous)', () => {
  const waiting = (over: Partial<GroupView> = {}): GroupView => ({
    groupNo: 3,
    groupType: 'teach_pair',
    done: false,
    checkedCount: 1,
    memberCount: 2,
    members: [
      {
        name: 'はな',
        role: 'teach',
        checked: true,
        recheck: null,
        squad: 'off',
        visitingGroupNo: null,
      },
      {
        name: 'そら',
        role: 'learn',
        checked: false,
        recheck: null,
        squad: 'off',
        visitingGroupNo: null,
      },
    ],
    messageCount: 0,
    helpCalledAt: null,
    peerHelp: null,
    ...over,
  });

  it('shows a quiet 1/2 and who has checked off on wide cards', () => {
    mockPhone(false);
    renderGrid([waiting()]);
    expect(screen.getByRole('img', { name: '完了チェック 1 / 2人' })).toHaveTextContent('1/2');
    expect(screen.getAllByRole('img', { name: '完了チェック済み' })).toHaveLength(1);
    expect(screen.queryByTitle('完了')).not.toBeInTheDocument();
  });

  it('lets an open call take the state slot', () => {
    mockPhone(false);
    renderGrid([waiting({ helpCalledAt: 5_000 })]);
    expect(screen.queryByRole('img', { name: '完了チェック 1 / 2人' })).not.toBeInTheDocument();
    // The member tick still says who has checked off.
    expect(screen.getByRole('img', { name: '完了チェック済み' })).toBeInTheDocument();
  });

  it('shows no progress before anyone checked off, and on phones in the compact row', () => {
    mockPhone(true);
    const { rerender } = renderGrid([
      waiting({
        checkedCount: 0,
        members: [
          {
            name: 'はな',
            role: 'teach',
            checked: false,
            recheck: null,
            squad: 'off',
            visitingGroupNo: null,
          },
          {
            name: 'そら',
            role: 'learn',
            checked: false,
            recheck: null,
            squad: 'off',
            visitingGroupNo: null,
          },
        ],
      }),
    ]);
    expect(screen.queryByRole('img', { name: /完了チェック/ })).not.toBeInTheDocument();
    rerender(
      <GroupsGrid
        view={makeView([waiting()])}
        onOpenChat={() => undefined}
        onToggleChat={() => undefined}
        chatBusy={false}
        offline={false}
        onGroupSize={() => undefined}
        groupSizeBusy={false}
        onToggleAvoidRepeat={() => undefined}
        avoidRepeatBusy={false}
        onToggleSquad={() => undefined}
        squadBusy={false}
        serverNow={10_000}
      />,
    );
    expect(screen.getByRole('img', { name: '完了チェック 1 / 2人' })).toBeInTheDocument();
  });

  it('opens もう一回チェック marks member by member in the class-wide group', () => {
    mockPhone(false);
    renderGrid([
      {
        groupNo: 1,
        groupType: 'all_help',
        done: false,
        checkedCount: 1,
        memberCount: 3,
        members: [
          {
            name: 'a',
            role: 'learn',
            checked: true,
            recheck: 'unsure',
            squad: 'off',
            visitingGroupNo: null,
          },
          {
            name: 'b',
            role: 'learn',
            checked: false,
            recheck: null,
            squad: 'off',
            visitingGroupNo: null,
          },
          {
            name: 'c',
            role: 'learn',
            checked: false,
            recheck: null,
            squad: 'off',
            visitingGroupNo: null,
          },
        ],
        messageCount: 0,
        helpCalledAt: null,
        peerHelp: null,
      },
    ]);
    expect(screen.getByRole('img', { name: 'もう一回チェック：だいたいOK' })).toBeInTheDocument();
    expect(screen.queryByRole('img', { name: /まだ答えていません/ })).not.toBeInTheDocument();
    expect(screen.getByRole('img', { name: '完了チェック 1 / 3人' })).toBeInTheDocument();
  });
});

describe('GroupsGrid — おたすけ隊 overlay', () => {
  const member = (name: string, over: Partial<GroupView['members'][number]> = {}) => ({
    name,
    role: 'teach' as const,
    checked: true,
    recheck: null,
    squad: 'off' as const,
    visitingGroupNo: null,
    ...over,
  });
  const groups: GroupView[] = [
    {
      groupNo: 1,
      groupType: 'teach_pair',
      done: true,
      checkedCount: 2,
      memberCount: 2,
      members: [
        member('はな', { squad: 'helping', visitingGroupNo: 2 }),
        member('そら', { squad: 'standby' }),
      ],
      messageCount: 0,
      helpCalledAt: null,
      peerHelp: null,
    },
    {
      groupNo: 2,
      groupType: 'teach_pair',
      done: false,
      checkedCount: 0,
      memberCount: 2,
      members: [
        member('りく', { checked: false }),
        member('ゆい', { checked: false, role: 'learn' }),
      ],
      messageCount: 0,
      helpCalledAt: null,
      peerHelp: { status: 'helping', requestedAt: 1, helperName: 'はな', since: 2 },
    },
  ];

  it('keeps the helper in the home card and badges the visited card (no member moves)', async () => {
    mockPhone(false);
    renderGrid(groups);
    // Home card: still both members, each with its squad mark.
    const home = document.getElementById('group-card-1');
    const visited = document.getElementById('group-card-2');
    expect(home && within(home).getByText('はな')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'グループ2をおたすけ中' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'おたすけ隊・待機中' })).toBeInTheDocument();
    // Visited card: its own two members only, plus the header pill with the details.
    expect(visited && within(visited).queryByText('はな')).not.toBeInTheDocument();
    expect(visited?.querySelectorAll('li')).toHaveLength(2);
    const pill = screen.getByRole('button', {
      name: 'グループ 2：おたすけ隊 おたすけ中（くわしく見る）',
    });
    await userEvent.click(pill);
    const details = await screen.findByRole('dialog');
    expect(within(details).getByText('はな')).toBeInTheDocument();
    expect(within(details).getByText('さんが来ています')).toBeInTheDocument();
  });
});
