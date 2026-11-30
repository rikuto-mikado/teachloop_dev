import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Menu } from './Menu';

const setup = () => {
  const end = vi.fn();
  const close = vi.fn();
  render(
    <Menu
      label="その他の操作"
      trigger={<span>⋯</span>}
      items={[
        { label: 'QRコード表示', onSelect: () => undefined },
        { label: '授業を終了する', onSelect: end, section: true },
        { label: '部屋を閉じる', onSelect: close, tone: 'danger', section: true },
      ]}
    />,
  );
  return { end, close, button: screen.getByRole('button', { name: 'その他の操作' }) };
};

describe('Menu', () => {
  it('opens on the page (portal) with sections, focusing the first item', async () => {
    const { button } = setup();
    await userEvent.click(button);
    const menu = screen.getByRole('menu', { name: 'その他の操作' });
    expect(menu.parentElement).toBe(document.body);
    expect(button).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getAllByRole('separator')).toHaveLength(2);
    expect(screen.getByRole('menuitem', { name: 'QRコード表示' })).toHaveFocus();
  });

  it('moves with the arrow keys and runs the chosen item', async () => {
    const { end } = setup();
    await userEvent.click(screen.getByRole('button', { name: 'その他の操作' }));
    await userEvent.keyboard('{ArrowDown}');
    expect(screen.getByRole('menuitem', { name: '授業を終了する' })).toHaveFocus();
    await userEvent.keyboard('{End}');
    expect(screen.getByRole('menuitem', { name: '部屋を閉じる' })).toHaveFocus();
    await userEvent.keyboard('{Home}{ArrowDown}{Enter}');
    expect(end).toHaveBeenCalledOnce();
  });

  it('closes on Escape and gives the focus back', async () => {
    const { button } = setup();
    await userEvent.click(button);
    await userEvent.keyboard('{Escape}');
    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(button).toHaveFocus();
  });
});
