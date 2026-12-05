import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { PHONE_QUERY } from '@/lib/useMediaQuery';
import { Modal } from './Modal';

function mockPhoneMedia(isPhone: boolean) {
  const original = Object.getOwnPropertyDescriptor(window, 'matchMedia');
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: (query: string): MediaQueryList =>
      ({
        matches: query === PHONE_QUERY ? isPhone : false,
        media: query,
        onchange: null,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
        dispatchEvent: () => false,
      }) as unknown as MediaQueryList,
  });
  return () => {
    if (original) {
      Object.defineProperty(window, 'matchMedia', original);
    }
  };
}

function mockVisualViewport(height: number, offsetTop: number) {
  const listeners = new Map<string, Set<() => void>>();
  const vv = {
    height,
    offsetTop,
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

describe('Modal mobileFullScreen', () => {
  const cleanups: (() => void)[] = [];

  afterEach(() => {
    while (cleanups.length > 0) cleanups.pop()?.();
  });

  it('renders full-bleed on phones and tracks visualViewport resize and scroll', () => {
    cleanups.push(mockPhoneMedia(true));
    const { vv, restore } = mockVisualViewport(844, 0);
    cleanups.push(restore);

    render(
      <Modal open onClose={() => undefined} title="グループチャット" mobileFullScreen>
        <div>body</div>
      </Modal>,
    );

    const dialog = screen.getByRole('dialog');
    const wrapper = dialog.parentElement;
    expect(dialog.className).toContain('rounded-none');
    expect(dialog.className).toContain('h-full');
    expect(wrapper?.className).toContain('p-0');
    expect(wrapper?.style.height).toBe('844px');
    expect(wrapper?.style.top).toBe('0px');
    expect(wrapper?.style.bottom).toBe('auto');

    act(() => {
      vv.height = 460;
      vv.offsetTop = 44;
      vv.emit('resize');
    });
    expect(wrapper?.style.height).toBe('460px');
    expect(wrapper?.style.top).toBe('44px');

    act(() => {
      vv.offsetTop = 68;
      vv.emit('scroll');
    });
    expect(wrapper?.style.top).toBe('68px');
  });

  it('does not apply visualViewport inline positioning on desktop or non-mobileFullScreen modals', () => {
    cleanups.push(mockPhoneMedia(false));
    const { restore } = mockVisualViewport(900, 0);
    cleanups.push(restore);

    const { rerender } = render(
      <Modal open onClose={() => undefined} title="グループチャット" mobileFullScreen>
        <div>body</div>
      </Modal>,
    );

    const desktopWrapper = screen.getByRole('dialog').parentElement;
    expect(desktopWrapper?.style.height).toBe('');
    expect(desktopWrapper?.style.top).toBe('');

    cleanups.push(mockPhoneMedia(true));
    rerender(
      <Modal open onClose={() => undefined} title="通常モーダル">
        <div>body</div>
      </Modal>,
    );

    const standardDialog = screen.getByRole('dialog');
    expect(standardDialog.className).not.toContain('rounded-none');
    expect(standardDialog.parentElement?.className).toContain('p-3');
    expect(standardDialog.parentElement?.style.height).toBe('');
  });
});
