import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it } from 'vitest';
import { GUIDE_PATH } from '@/features/guide/guideConfig';
import { setLang } from '@/lib/i18n';
import { LandingFooter } from './LandingFooter';

function inRouter(ui: ReactNode) {
  return render(<MemoryRouter>{ui}</MemoryRouter>);
}

afterEach(() => setLang('ja', false));

describe('LandingFooter', () => {
  it('keeps the one-line data note and opens the privacy & usage guide from it', async () => {
    inRouter(<LandingFooter />);
    expect(
      screen.getByText(
        /部屋は授業のあいだだけ使えます。記録は部屋を閉じるか、12時間たつと自動で消えます。/,
      ),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'データと利用案内' }));
    const dialog = screen.getByRole('dialog', { name: 'データと利用案内' });
    // The three guarantees come first, before the details.
    expect(
      within(dialog)
        .getAllByRole('listitem')
        .slice(0, 3)
        .map((li) => li.textContent),
    ).toEqual(['アカウント不要', 'DB保存なし・12時間で自動消去', '広告・追跡ゼロ']);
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
    inRouter(<LandingFooter />);
    expect(__BUILD_DATE__).toMatch(/^\d{4}\.\d{2}\.\d{2}$/);
    expect(screen.getByText(`v${__BUILD_DATE__}`)).toBeInTheDocument();
    expect(screen.getByText(`バージョン ${__BUILD_DATE__}（この日に更新）`)).toHaveClass('sr-only');
  });

  it('shows the maintenance window with its explanation', async () => {
    inRouter(<LandingFooter />);
    expect(screen.getByText('毎週土曜 22:00–24:00 JST')).toHaveClass('tnum');
    await userEvent.click(screen.getByRole('button', { name: 'メンテナンスについて' }));
    expect(screen.getByRole('note')).toHaveTextContent(/軽微な更新は 23:00–24:00/);
  });

  it('links to the user guide in-app, above the author card', () => {
    inRouter(<LandingFooter />);
    const guide = screen.getByRole('link', { name: /使い方ガイド/ });
    expect(guide).toHaveAttribute('href', GUIDE_PATH);
    expect(guide).not.toHaveAttribute('target');
    expect(guide).toHaveTextContent('画面付き・A4 PDF あり');
    const github = screen.getByRole('link', { name: /GitHub/ });
    expect(github).toHaveAttribute('target', '_blank');
    expect(guide.compareDocumentPosition(github) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('speaks English on the guide card and in the dialog', async () => {
    setLang('en', false);
    inRouter(<LandingFooter />);
    expect(screen.getByRole('link', { name: /User Guide/ })).toHaveTextContent(
      'Visual guide · A4 PDF',
    );
    await userEvent.click(screen.getByRole('button', { name: 'Privacy & usage' }));
    const dialog = screen.getByRole('dialog', { name: 'Privacy & usage' });
    expect(within(dialog).getByText('Zero ads & tracking')).toBeInTheDocument();
  });
});
