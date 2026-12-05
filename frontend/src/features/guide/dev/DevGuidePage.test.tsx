import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { setLang } from '@/lib/i18n';
import { PHONE_QUERY } from '@/lib/useMediaQuery';
import { GuidePage } from '../GuidePage';
import { DEV_GUIDE_PATH, DEV_PDF_FILE, devPdfUrl, GUIDE_PATH } from '../guideConfig';
import { devGuideCopy, type DevBlock, type DevChapter } from './copy';
import { DevGuidePage } from './DevGuidePage';
import { diagramNumbers, diagramsUsed } from './logic';

function chaptersIn(lang: 'ja' | 'en'): readonly DevChapter[] {
  setLang(lang, false);
  return devGuideCopy.chapters;
}

/** Everything but the words: the two languages must be the same document. */
function skeleton(block: DevBlock): unknown {
  switch (block.kind) {
    case 'diagram':
      return ['diagram', block.diagram, block.portraitCaption !== undefined];
    case 'cards':
      return ['cards', block.items.map((i) => i.icon)];
    case 'steps':
      return ['steps', block.items.length];
    case 'code':
      return ['code', block.groups.map((g) => g.lines.map((l) => l.cmd))];
    case 'tip':
      return ['tip', block.tone];
    case 'p':
      return ['p'];
  }
}

/** Array lengths inside the diagram labels (the i18n key check treats arrays as leaves). */
function arrayLengths(value: unknown, path = ''): string[] {
  if (Array.isArray(value)) {
    return [`${path}#${value.length}`, ...value.flatMap((v, i) => arrayLengths(v, `${path}.${i}`))];
  }
  if (value === null || typeof value !== 'object') return [];
  return Object.entries(value).flatMap(([k, v]) => arrayLengths(v, `${path}.${k}`));
}

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/" element={<h1>home</h1>} />
        <Route path={GUIDE_PATH} element={<GuidePage />} />
        <Route path={DEV_GUIDE_PATH} element={<DevGuidePage />} />
      </Routes>
    </MemoryRouter>,
  );
}

afterEach(() => {
  setLang('ja', false);
  vi.restoreAllMocks();
});

describe('developer guide content', () => {
  it('has the same chapters, blocks and diagrams in Japanese and English', () => {
    const ja = chaptersIn('ja');
    const en = chaptersIn('en');
    expect(en.map((c) => c.id)).toEqual(ja.map((c) => c.id));
    ja.forEach((chapter, i) => {
      expect(en[i]?.blocks.map(skeleton), chapter.id).toEqual(chapter.blocks.map(skeleton));
    });
    setLang('ja', false);
    const jaLabels = arrayLengths(devGuideCopy.diagrams);
    const jaFacts = devGuideCopy.facts.map((f) => f.value);
    setLang('en', false);
    expect(arrayLengths(devGuideCopy.diagrams)).toEqual(jaLabels);
    expect(devGuideCopy.facts.map((f) => f.value)).toEqual(jaFacts);
  });

  it('shows each of the four diagrams once, numbered through the guide', () => {
    const chapters = chaptersIn('ja');
    expect(diagramsUsed(chapters)).toEqual(['system', 'modules', 'lifecycle', 'security']);
    const numbers = diagramNumbers(chapters);
    const diagramNos = chapters.flatMap((ch, i) =>
      ch.blocks.flatMap((b, j) => (b.kind === 'diagram' ? [numbers[i]?.[j]] : [])),
    );
    expect(diagramNos).toEqual([1, 2, 3, 4]);
  });

  it('ships both architecture PDFs as static files', () => {
    const files = new Set(
      Object.keys(import.meta.glob('/public/guide/*.pdf')).map((p) => p.replace(/^\/public/, '')),
    );
    for (const lang of ['ja', 'en'] as const) {
      expect(files.has(devPdfUrl(lang)), DEV_PDF_FILE[lang]).toBe(true);
    }
  });
});

describe('DevGuidePage', () => {
  it('renders every chapter and every diagram as one labelled image', () => {
    renderAt(DEV_GUIDE_PATH);
    expect(document.title).toBe('TeachLoop 開発者ガイド');
    const toc = screen.getAllByRole('navigation', { name: '開発者ガイドの目次' })[0];
    expect(toc?.querySelectorAll('a[href^="#"]')).toHaveLength(devGuideCopy.chapters.length);
    for (const chapter of devGuideCopy.chapters) {
      expect(screen.getByRole('heading', { level: 2, name: chapter.title })).toBeInTheDocument();
    }
    const d = devGuideCopy.diagrams;
    for (const title of [d.system.title, d.modules.title, d.lifecycle.title, d.security.title]) {
      expect(screen.getByRole('img', { name: new RegExp(title) })).toBeInTheDocument();
    }
  });

  it('downloads the architecture PDF of the language on screen', () => {
    renderAt(DEV_GUIDE_PATH);
    const ja = screen.getAllByRole('link', { name: /PDF/ })[0];
    expect(ja).toHaveAttribute('href', devPdfUrl('ja'));
    expect(ja).toHaveAttribute('download', 'TeachLoop-Architecture-JA.pdf');
    act(() => setLang('en', false));
    const en = screen.getAllByRole('link', { name: /PDF/ })[0];
    expect(en).toHaveAttribute('href', devPdfUrl('en'));
    expect(en).toHaveAttribute('download', 'TeachLoop-Architecture-EN.pdf');
    expect(document.title).toBe('TeachLoop Developer Guide');
  });

  it('goes home from the logo', async () => {
    renderAt(DEV_GUIDE_PATH);
    const header = screen.getAllByRole('banner')[0];
    if (!header) throw new Error('no header');
    await userEvent.click(within(header).getByRole('link', { name: 'TeachLoop トップへ' }));
    expect(screen.getByRole('heading', { level: 1, name: 'home' })).toBeInTheDocument();
  });

  it('moves between the user guide and the developer guide', async () => {
    renderAt(GUIDE_PATH);
    await userEvent.click(screen.getByRole('link', { name: '開発者向け' }));
    expect(
      screen.getByRole('heading', { level: 2, name: devGuideCopy.chapters[0]?.title }),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole('link', { name: '使い方ガイド' }));
    expect(screen.getByRole('link', { name: '開発者向け' })).toBeInTheDocument();
  });

  it('starts at the top whenever you enter either guide', async () => {
    const scrollTo = vi.spyOn(window, 'scrollTo');
    renderAt(GUIDE_PATH);
    expect(scrollTo).toHaveBeenCalledTimes(1);
    expect(scrollTo).toHaveBeenLastCalledWith({ top: 0, left: 0, behavior: 'instant' });
    await userEvent.click(screen.getByRole('link', { name: '開発者向け' }));
    expect(scrollTo).toHaveBeenCalledTimes(2);
    await userEvent.click(screen.getByRole('link', { name: '使い方ガイド' }));
    expect(scrollTo).toHaveBeenCalledTimes(3);
    expect(scrollTo).toHaveBeenLastCalledWith({ top: 0, left: 0, behavior: 'instant' });
  });

  it('lands a direct link on its chapter instead of the top', () => {
    const scrollTo = vi.spyOn(window, 'scrollTo');
    const intoView = vi.spyOn(Element.prototype, 'scrollIntoView');
    renderAt(`${DEV_GUIDE_PATH}#lifecycle`);
    expect(scrollTo).not.toHaveBeenCalled();
    expect(intoView).toHaveBeenCalledTimes(1);
    expect(intoView.mock.contexts[0]).toBe(document.getElementById('lifecycle'));
  });

  it('turns off the browser’s scroll restoration only while a guide is open', () => {
    window.history.scrollRestoration = 'auto';
    const view = renderAt(GUIDE_PATH);
    expect(window.history.scrollRestoration).toBe('manual');
    view.unmount();
    expect(window.history.scrollRestoration).toBe('auto');
  });
});

/** jsdom has no layout: make every width query answer like a portrait phone. */
function asPhone() {
  vi.spyOn(window, 'matchMedia').mockImplementation(
    (query: string) =>
      ({
        matches: query === PHONE_QUERY,
        media: query,
        onchange: null,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
        dispatchEvent: () => false,
      }) as unknown as MediaQueryList,
  );
}

describe('DevGuidePage on phones', () => {
  it('draws every diagram in its portrait layout, under the same accessible name', () => {
    asPhone();
    renderAt(DEV_GUIDE_PATH);
    const d = devGuideCopy.diagrams;
    for (const title of [d.system.title, d.modules.title, d.lifecycle.title, d.security.title]) {
      const img = screen.getByRole('img', { name: new RegExp(title) });
      expect(img.getAttribute('viewBox')).toMatch(/^0 0 340 /);
    }
  });

  it('describes a stacked diagram without left and right', () => {
    asPhone();
    renderAt(DEV_GUIDE_PATH);
    const block = devGuideCopy.chapters
      .flatMap((ch) => ch.blocks)
      .find((b) => b.kind === 'diagram' && b.portraitCaption !== undefined);
    if (block?.kind !== 'diagram' || !block.portraitCaption) throw new Error('no portrait caption');
    expect(screen.getByText(block.portraitCaption)).toBeInTheDocument();
    expect(screen.queryByText(block.caption)).toBeNull();
  });

  it('opens the full wide diagram in the zoom viewer', async () => {
    asPhone();
    renderAt(DEV_GUIDE_PATH);
    await userEvent.click(screen.getByRole('button', { name: '図1の全体図を拡大して見る' }));
    const dialog = screen.getByRole('dialog');
    const wide = within(dialog).getByRole('img', {
      name: new RegExp(devGuideCopy.diagrams.system.title),
    });
    expect(wide.getAttribute('viewBox')).toBe('0 0 1000 600');
  });
});

describe('DevGuidePage commands', () => {
  it('copies a command with one tap and says so', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    renderAt(DEV_GUIDE_PATH);
    const code = devGuideCopy.chapters.flatMap((ch) => ch.blocks).find((b) => b.kind === 'code');
    const cmd = code?.kind === 'code' ? code.groups[0]?.lines[0]?.cmd : undefined;
    if (!cmd) throw new Error('no command');
    await userEvent.click(screen.getByRole('button', { name: devGuideCopy.copyCommand(cmd) }));
    expect(writeText).toHaveBeenCalledWith(cmd);
    await waitFor(() => expect(screen.getByText(devGuideCopy.copied)).toBeInTheDocument());
  });
});
