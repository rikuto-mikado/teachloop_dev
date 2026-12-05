import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { TeacherView } from '@/types/protocol';
import { LiveStats } from './LiveStats';

const makeView = (over: Partial<TeacherView> = {}): TeacherView => ({
  roomCode: '123456',
  round: 1,
  status: 'ANSWERING',
  title: '一次関数',
  isLocked: false,
  chatEnabled: false,
  participantCount: 6,
  maxParticipants: 50,
  participants: [],
  totalJoined: 6,
  totalAnswered: 4,
  okNames: ['はな', 'れん'],
  unsureNames: ['そら'],
  helpNames: ['ゆい'],
  unansweredNames: ['あおい', 'りく'],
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

describe('LiveStats', () => {
  it('renders all 4 answer boxes with stable fixed heights on < lg and internal scrolling', () => {
    const { container } = render(<LiveStats view={makeView()} />);
    const sections = Array.from(container.querySelectorAll('section'));
    expect(sections).toHaveLength(4);
    for (const section of sections) {
      expect(section.className).toContain('h-44');
      expect(section.className).toContain('sm:h-52');
      expect(section.className).toContain('lg:h-auto');
    }

    const lists = Array.from(container.querySelectorAll('ul'));
    expect(lists).toHaveLength(4);
    for (const list of lists) {
      expect(list.className).toContain('overflow-y-auto');
      expect(list.className).toContain('overscroll-contain');
    }
  });

  it('keeps fixed box heights for both empty boxes and large (40-student) classes', () => {
    const forty = Array.from({ length: 40 }, (_, i) => `生徒${i + 1}`);
    const { container } = render(
      <LiveStats
        view={makeView({
          participantCount: 40,
          totalJoined: 40,
          totalAnswered: 0,
          okNames: [],
          unsureNames: [],
          helpNames: [],
          unansweredNames: forty,
        })}
      />,
    );

    const sections = Array.from(container.querySelectorAll('section'));
    expect(sections).toHaveLength(4);
    for (const section of sections) {
      expect(section.className).toContain('h-44');
      expect(section.className).toContain('lg:h-auto');
    }

    expect(screen.getAllByText('なし')).toHaveLength(3);
    const thinkingSection = sections[3];
    expect(thinkingSection).toBeDefined();
    if (!thinkingSection) return;
    const thinkingList = within(thinkingSection).getByRole('list');
    expect(within(thinkingList).getAllByRole('listitem')).toHaveLength(40);
    expect(thinkingList.className).toContain('overflow-y-auto');
    expect(thinkingList.className).toContain('overscroll-contain');
  });
});
