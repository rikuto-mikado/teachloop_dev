import { render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ChatMessageView, MatchInfo } from '@/types/protocol';
import { MatchResult } from './MatchResult';

/** Pretend to be a wide screen (≥ lg) for the layouts chosen with `useMediaQuery`. */
let wide = true;
beforeEach(() => {
  wide = true;
  vi.spyOn(window, 'matchMedia').mockImplementation(
    (query: string) =>
      ({
        matches: (wide && query.includes('min-width')) || query.includes('pointer: fine'),
        media: query,
        onchange: null,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
        dispatchEvent: () => false,
      }) as unknown as MediaQueryList,
  );
});
afterEach(() => {
  vi.restoreAllMocks();
});

const msg = (id: number, over: Partial<ChatMessageView> = {}): ChatMessageView => ({
  id,
  name: 'そら',
  text: `m${id}`,
  at: 1_000 + id,
  fromTeacher: false,
  fromHelper: false,
  mine: false,
  deleted: false,
  ...over,
});

const info = (over: Partial<MatchInfo> = {}): MatchInfo => ({
  groupNo: 2,
  groupType: 'teach_pair',
  myRole: 'teach',
  done: false,
  myChecked: false,
  checkedCount: 0,
  memberCount: 2,
  partners: [{ name: 'そら', role: 'learn', checked: false }],
  chat: [],
  helpCalledAt: null,
  helpOrder: null,
  peerHelp: null,
  squadStandby: 0,
  ...over,
});

const ui = (matchInfo: MatchInfo) => (
  <MatchResult
    title="一次関数"
    info={matchInfo}
    sending={false}
    disabled={false}
    onCheck={vi.fn()}
    onChatSend={() => Promise.resolve(true)}
    timer={null}
    clockOffset={0}
    onFind={null}
    recheck={null}
    callSending={false}
    onCall={() => undefined}
    helpCallEnabled
    peer={null}
    squad={null}
    onVisitChatSend={() => Promise.resolve(true)}
  />
);

describe('MatchResult on wide screens', () => {
  it('shows the group chat as an always-open panel beside the group card', () => {
    render(ui(info({ chat: [msg(1)] })));
    const panel = screen.getByRole('region', { name: /グループチャット（グループ 2）/ });
    expect(within(panel).getByText('m1')).toBeInTheDocument();
    expect(within(panel).getByRole('textbox')).toBeInTheDocument();
    expect(panel).toHaveAccessibleDescription(/このチャットは先生も見ることができます/);
    // No entry button or sheet: the panel is the chat.
    expect(screen.queryByRole('button', { name: /^グループチャット/ })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /教え合い完了！/ })).toBeInTheDocument();
  });

  it('fits one screen beside the chat: viewport lock, full-height panel, no repeated title', () => {
    const { container } = render(ui(info({ chat: [msg(1)] })));
    // The frame (StudentRoom) locks to the viewport only while this layout is mounted.
    const lock = container.querySelector('[data-viewport-lock]');
    expect(lock).not.toBeNull();
    const panel = screen.getByRole('region', { name: /グループチャット/ });
    expect(panel).toHaveClass('h-full', 'min-h-0');
    expect(panel).not.toHaveClass('sticky');
    // The question is in the wide header bar: the page heading stays for screen readers.
    expect(screen.getByRole('heading', { level: 1, name: '一次関数 のペア' })).toHaveClass(
      'sr-only',
    );
    // The left column scrolls on its own only as a fallback.
    const column = lock?.firstElementChild;
    expect(column).toHaveClass('min-h-0', 'overflow-y-auto');
    expect(column).toHaveTextContent('グループ2');
    expect(column).toHaveTextContent('教えてあげよう！');
  });

  it('never locks the viewport without the chat panel (phones, chat off)', () => {
    const { container, rerender } = render(ui(info({ chat: null })));
    expect(container.querySelector('[data-viewport-lock]')).toBeNull();
    expect(screen.getByRole('heading', { level: 1 })).not.toHaveClass('sr-only');
    wide = false;
    rerender(ui(info({ chat: [msg(1)] })));
    expect(container.querySelector('[data-viewport-lock]')).toBeNull();
    expect(screen.getByRole('heading', { level: 1 })).not.toHaveClass('sr-only');
  });

  it('keeps the panel read-only when the teacher turns chat off mid-activity', () => {
    const { rerender } = render(ui(info({ chat: [msg(1)] })));
    rerender(ui(info({ chat: null })));
    const panel = screen.getByRole('region', { name: /グループチャット/ });
    expect(within(panel).getByText('m1')).toBeInTheDocument();
    expect(within(panel).getByText('先生がチャットをオフにしました。')).toBeInTheDocument();
    expect(within(panel).queryByRole('textbox')).not.toBeInTheDocument();
  });

  it('keeps the read-only thread across a resize below and back above the breakpoint', () => {
    const { rerender } = render(ui(info({ chat: [msg(1)] })));
    rerender(ui(info({ chat: null })));
    wide = false;
    rerender(ui(info({ chat: null })));
    expect(screen.queryByRole('region', { name: /グループチャット/ })).not.toBeInTheDocument();
    wide = true;
    rerender(ui(info({ chat: null })));
    const panel = screen.getByRole('region', { name: /グループチャット/ });
    expect(within(panel).getByText('m1')).toBeInTheDocument();
  });

  it('uses one centred column when chat was off from the start or nobody is in the group', () => {
    const { rerender } = render(ui(info({ chat: null })));
    expect(screen.queryByRole('region', { name: /グループチャット/ })).not.toBeInTheDocument();
    rerender(ui(info({ partners: [], memberCount: 1 })));
    expect(screen.queryByRole('region', { name: /グループチャット/ })).not.toBeInTheDocument();
    expect(screen.getByText('先生に声をかけてね')).toBeInTheDocument();
  });

  it('drops a read-only panel once the group changes (rematch with chat off)', () => {
    const { rerender } = render(ui(info({ chat: [msg(1)] })));
    rerender(ui(info({ chat: null, groupNo: 3 })));
    expect(screen.queryByRole('region', { name: /グループチャット/ })).not.toBeInTheDocument();
  });
});
