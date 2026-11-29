import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { ThemeSwitch } from '@/components/ThemeSwitch';
import { getTheme, setTheme } from './theme';

afterEach(() => setTheme('system'));

describe('theme', () => {
  it('follows the device by default and stores an explicit choice', () => {
    expect(getTheme()).toBe('system');
    expect(document.documentElement.hasAttribute('data-theme')).toBe(false);
    setTheme('dark');
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(localStorage.getItem('teachloop.theme')).toBe('dark');
    setTheme('system');
    expect(document.documentElement.hasAttribute('data-theme')).toBe(false);
    expect(localStorage.getItem('teachloop.theme')).toBeNull();
  });

  it('offers the three choices and marks the active one', async () => {
    render(<ThemeSwitch />);
    await userEvent.click(screen.getByRole('button', { name: /表示テーマ：端末に合わせる/ }));
    const radios = screen.getAllByRole('radio');
    expect(radios.map((r) => r.textContent)).toEqual([
      expect.stringContaining('端末に合わせる'),
      'ライト',
      'ダーク',
    ]);
    expect(radios[0]).toHaveAttribute('aria-checked', 'true');
    await userEvent.click(screen.getByRole('radio', { name: 'ダーク' }));
    expect(getTheme()).toBe('dark');
    expect(screen.getByRole('button', { name: /表示テーマ：ダーク/ })).toBeInTheDocument();
  });
});
