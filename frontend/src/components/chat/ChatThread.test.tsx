import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ChatMessageView } from '@/types/protocol';
import { ChatThread } from './ChatThread';

const messages: ChatMessageView[] = [
  {
    id: 1,
    name: 'たろう',
    text: 'こんにちは',
    at: 1_000,
    fromTeacher: false,
    fromHelper: false,
    mine: false,
    deleted: false,
  },
  {
    id: 2,
    name: 'はな',
    text: 'よろしく',
    at: 2_000,
    fromTeacher: false,
    fromHelper: false,
    mine: true,
    deleted: false,
  },
];

function installMockVisualViewport() {
  const listeners = new Map<string, Set<() => void>>();
  const vv = {
    height: 800,
    offsetTop: 0,
    addEventListener: (type: string, cb: () => void) => {
      const set = listeners.get(type) ?? new Set();
      set.add(cb);
      listeners.set(type, set);
    },
    removeEventListener: (type: string, cb: () => void) => {
      listeners.get(type)?.delete(cb);
    },
    emit: (type: string) => {
      listeners.get(type)?.forEach((cb) => cb());
    },
  };
  const original = window.visualViewport;
  Object.defineProperty(window, 'visualViewport', { configurable: true, value: vv });
  return {
    vv,
    restore: () => {
      Object.defineProperty(window, 'visualViewport', { configurable: true, value: original });
    },
  };
}

describe('ChatThread', () => {
  const cleanups: (() => void)[] = [];

  afterEach(() => {
    while (cleanups.length > 0) cleanups.pop()?.();
  });

  it('stays pinned to the bottom when the mobile keyboard resizes visualViewport', () => {
    const { vv, restore } = installMockVisualViewport();
    cleanups.push(restore);

    render(<ChatThread messages={messages} />);
    const log = screen.getByRole('log');
    Object.defineProperty(log, 'scrollHeight', { configurable: true, value: 900 });
    Object.defineProperty(log, 'clientHeight', { configurable: true, value: 400 });
    const scrollTo = vi.fn();
    log.scrollTo = scrollTo;

    act(() => {
      vv.height = 420;
      vv.emit('resize');
    });

    expect(scrollTo).toHaveBeenCalledWith({ top: 900, behavior: 'auto' });
  });

  it('does not yank scroll position on keyboard resize when the reader scrolled up', () => {
    const { vv, restore } = installMockVisualViewport();
    cleanups.push(restore);

    render(<ChatThread messages={messages} />);
    const log = screen.getByRole('log');
    Object.defineProperty(log, 'scrollHeight', { configurable: true, value: 1000 });
    Object.defineProperty(log, 'clientHeight', { configurable: true, value: 400 });
    Object.defineProperty(log, 'scrollTop', { configurable: true, value: 100 });
    // First scroll syncs lastHeightRef; second scroll at same clientHeight marks reader scrolled up.
    fireEvent.scroll(log);
    fireEvent.scroll(log);

    const scrollTo = vi.fn();
    log.scrollTo = scrollTo;

    act(() => {
      vv.height = 420;
      vv.emit('resize');
    });

    expect(scrollTo).not.toHaveBeenCalled();
  });

  it('tags a visiting おたすけ隊 helper next to their name', () => {
    render(
      <ChatThread
        messages={[
          ...messages,
          {
            id: 3,
            name: 'りく',
            text: 'どこでつまってる？',
            at: 3_000,
            fromTeacher: false,
            fromHelper: true,
            mine: false,
            deleted: false,
          },
        ]}
      />,
    );
    expect(screen.getAllByText('おたすけ')).toHaveLength(1);
    expect(screen.getByTitle('おたすけ隊')).toHaveTextContent('おたすけ');
  });
});
