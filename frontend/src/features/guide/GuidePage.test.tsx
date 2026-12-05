import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { setLang } from '@/lib/i18n';
import { guideCopy, type GuideBlock, type GuideChapter } from './copy';
import { GuidePage } from './GuidePage';
import { GUIDE_PATH, GUIDE_SLUG, PDF_FILE, pdfUrl } from './guideConfig';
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
        expect(files.has(`/guide/${GUIDE_SLUG}/${lang}/${shot}.webp`), shot).toBe(true);
      }
      expect(files.has(pdfUrl(lang)), PDF_FILE[lang]).toBe(true);
    }
  });

  it('is linked from nowhere else in the app', () => {
    const sources = import.meta.glob<string>('/src/**/*.{ts,tsx}', {
      query: '?raw',
      import: 'default',
      eager: true,
    });
    const mentions = Object.entries(sources)
      .filter(([, text]) => text.includes(GUIDE_SLUG) || /[\x27"`]\/guide\//.test(text))
      .map(([path]) => path)
      .filter((path) => !path.startsWith('/src/features/guide/'));
    // App.tsx routes to it through GUIDE_PATH without spelling the address.
    expect(mentions).toEqual([]);
    expect(GUIDE_PATH).toBe(`/guide/${GUIDE_SLUG}`);
  });
});

describe('GuidePage', () => {
  it('asks search engines to stay away only while it is open', () => {
    const view = render(<GuidePage />);
    const meta = document.head.querySelector('meta[name="robots"]');
    expect(meta?.getAttribute('content')).toBe('noindex, nofollow');
    view.unmount();
    expect(document.head.querySelector('meta[name="robots"]')).toBeNull();
  });

  it('downloads the PDF of the language on screen', () => {
    render(<GuidePage />);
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
    render(<GuidePage />);
    const toc = screen.getAllByRole('navigation', { name: 'ガイドの目次' })[0];
    expect(toc?.querySelectorAll('a[href^="#"]')).toHaveLength(guideCopy.chapters.length);
    for (const chapter of guideCopy.chapters) {
      expect(screen.getByRole('heading', { level: 2, name: chapter.title })).toBeInTheDocument();
    }
  });
});
