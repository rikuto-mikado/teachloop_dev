import { act, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it } from 'vitest';
import { setLang } from '@/lib/i18n';
import { guideCopy, type GuideBlock, type GuideChapter } from './copy';
import { GuidePage } from './GuidePage';
import { DEV_GUIDE_PATH, GUIDE_PATH, PDF_FILE, pdfUrl, shotUrl } from './guideConfig';
import { figureNumbers, shotsUsed } from './logic';
import { SHOTS } from './shots';

function chaptersIn(lang: 'ja' | 'en'): readonly GuideChapter[] {
  setLang(lang, false);
  return guideCopy.chapters;
}

/** Everything but the words: the two languages must be the same document. */
function skeleton(block: GuideBlock): unknown {
  switch (block.kind) {
    case 'figure':
      return ['figure', block.figure.shot, block.figure.pins?.map((p) => p.key) ?? []];
    case 'row':
      return ['row', block.figures.map((f) => [f.shot, f.pins?.map((p) => p.key) ?? []])];
    case 'steps':
    case 'faq':
      return [block.kind, block.items.length];
    case 'cards':
      return ['cards', block.items.map((i) => i.glyph)];
    case 'tip':
      return ['tip', block.tone];
    case 'p':
      return ['p'];
  }
}

afterEach(() => setLang('ja', false));

describe('guide content', () => {
  it('has the same chapters, blocks, figures and callouts in Japanese and English', () => {
    const ja = chaptersIn('ja');
    const en = chaptersIn('en');
    expect(en.map((c) => c.id)).toEqual(ja.map((c) => c.id));
    ja.forEach((chapter, i) => {
      expect(en[i]?.blocks.map(skeleton), chapter.id).toEqual(chapter.blocks.map(skeleton));
    });
  });

  it('shows every screenshot once, with each callout measured in both languages', () => {
    const used = shotsUsed(chaptersIn('ja'));
    expect(new Set(used).size).toBe(used.length);
    for (const lang of ['ja', 'en'] as const) {
      for (const chapter of chaptersIn(lang)) {
        for (const block of chapter.blocks) {
          const figures =
            block.kind === 'figure' ? [block.figure] : block.kind === 'row' ? block.figures : [];
          for (const f of figures) {
            for (const pin of f.pins ?? []) {
              const box = SHOTS[lang][f.shot].pins[pin.key];
              expect(box, `${lang} ${f.shot}.${pin.key}`).toBeDefined();
              const [x = 0, y = 0, w = 0, h = 0] = box ?? [];
              expect(x + w).toBeLessThanOrEqual(100.1);
              expect(y + h).toBeLessThanOrEqual(100.1);
            }
          }
        }
      }
    }
  });

  it('numbers figures through the whole guide', () => {
    const chapters = chaptersIn('ja');
    const numbers = figureNumbers(chapters);
    expect(numbers[0]).toEqual([1, 1]); // two card blocks, no figures yet
    expect(numbers[1]?.[0]).toBe(1);
    const last = shotsUsed(chapters).length;
    const afterLast = numbers.flat().at(-1);
    expect(afterLast).toBe(last + 1);
  });

  it('ships every picture and both PDFs as static files', () => {
    // Keys only: nothing is loaded, the glob just lists what is in public/.
    const files = new Set(
      Object.keys(import.meta.glob('/public/guide/**/*.{webp,pdf}')).map((path) =>
        path.replace(/^\/public/, ''),
      ),
    );
    for (const lang of ['ja', 'en'] as const) {
      for (const shot of Object.keys(SHOTS[lang])) {
        expect(files.has(shotUrl(lang, shot)), shot).toBe(true);
      }
      expect(files.has(pdfUrl(lang)), PDF_FILE[lang]).toBe(true);
    }
  });

  it('lives at the public /guide and is addressed only through GUIDE_PATH', () => {
    expect(GUIDE_PATH).toBe('/guide');
    const sources = import.meta.glob<string>('/src/**/*.{ts,tsx}', {
      query: '?raw',
      import: 'default',
      eager: true,
    });
    // App.tsx and the landing footer use GUIDE_PATH, so moving it again is a one-line change.
    const spelled = Object.entries(sources)
      .filter(([, text]) => /[\x27"]\/guide[\x27"/]/.test(text))
      .map(([path]) => path)
      .filter((path) => !path.startsWith('/src/features/guide/'));
    expect(spelled).toEqual([]);
  });
});

/** The guide's header links (home, developer guide) need a router. */
function renderGuide() {
  return render(
    <MemoryRouter initialEntries={[GUIDE_PATH]}>
      <GuidePage />
    </MemoryRouter>,
  );
}

describe('GuidePage', () => {
  it('is open to search engines (no robots meta)', () => {
    renderGuide();
    expect(document.head.querySelector('meta[name="robots"]')).toBeNull();
  });

  it('downloads the PDF of the language on screen', () => {
    renderGuide();
    const ja = screen.getAllByRole('link', { name: /PDFをダウンロード|PDF/ })[0];
    expect(ja?.getAttribute('href')).toBe(pdfUrl('ja'));
    expect(ja?.getAttribute('download')).toBe('TeachLoop-Guide-JA.pdf');
    act(() => setLang('en', false));
    const en = screen.getAllByRole('link', { name: /Download PDF|PDF/ })[0];
    expect(en?.getAttribute('href')).toBe(pdfUrl('en'));
    expect(en?.getAttribute('download')).toBe('TeachLoop-Guide-EN.pdf');
    expect(document.title).toBe('TeachLoop Guide');
  });

  it('lists every chapter in the contents and gives each a heading', () => {
    renderGuide();
    const toc = screen.getAllByRole('navigation', { name: 'ガイドの目次' })[0];
    expect(toc?.querySelectorAll('a[href^="#"]')).toHaveLength(guideCopy.chapters.length);
    for (const chapter of guideCopy.chapters) {
      expect(screen.getByRole('heading', { level: 2, name: chapter.title })).toBeInTheDocument();
    }
  });

  it('goes home from the logo and offers the developer guide in the header', () => {
    renderGuide();
    const header = screen.getAllByRole('banner')[0];
    if (!header) throw new Error('no header');
    expect(header.querySelector('a[aria-label="TeachLoop トップへ"]')).toHaveAttribute('href', '/');
    const dev = screen.getByRole('link', { name: '開発者向け' });
    expect(dev).toHaveAttribute('href', DEV_GUIDE_PATH);
    act(() => setLang('en', false));
    expect(screen.getByRole('link', { name: 'For developers' })).toHaveAttribute(
      'href',
      DEV_GUIDE_PATH,
    );
  });
});
