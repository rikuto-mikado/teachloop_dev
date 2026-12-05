import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { LandingFooter } from './LandingFooter';

describe('LandingFooter', () => {
  it('keeps the one-line data note and opens the privacy & usage guide from it', async () => {
    render(<LandingFooter />);
    expect(
      screen.getByText(
        /部屋は授業のあいだだけ使えます。記録は部屋を閉じるか、12時間たつと自動で消えます。/,
      ),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'データと利用案内' }));
    const dialog = screen.getByRole('dialog', { name: 'データと利用案内' });
    expect(
      within(dialog)
        .getAllByRole('heading', { level: 3 })
        .map((h) => h.textContent),
    ).toEqual([
      'データはずっとは残りません',
      '端末に残るもの・追跡なし',
      '授業で使うには',
      'メンテナンスと記録の保存',
    ]);
    expect(within(dialog).getByText(/1つの部屋に50人まで/)).toBeInTheDocument();
    const [, footerClose] = within(dialog).getAllByRole('button', { name: '閉じる' });
    if (!footerClose) throw new Error('no close button in the footer');
    await userEvent.click(footerClose);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('dates itself with the build day (CalVer) next to the copyright', () => {
    render(<LandingFooter />);
    expect(__BUILD_DATE__).toMatch(/^\d{4}\.\d{2}\.\d{2}$/);
    expect(screen.getByText(`v${__BUILD_DATE__}`)).toBeInTheDocument();
    expect(screen.getByText(`バージョン ${__BUILD_DATE__}（この日に更新）`)).toHaveClass('sr-only');
  });

  it('shows the maintenance window with its explanation', async () => {
    render(<LandingFooter />);
    expect(screen.getByText('毎週土曜 22:00–24:00 JST')).toHaveClass('tnum');
    await userEvent.click(screen.getByRole('button', { name: 'メンテナンスについて' }));
    expect(screen.getByRole('note')).toHaveTextContent(/軽微な更新は 23:00–24:00/);
  });
});
