import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import indexHtml from '../../index.html?raw';

const GEOMETRY = ['viewBox', 'd', 'cx', 'cy', 'r', 'aria-hidden'];

/**
 * Element tree as tag + classes + geometry, in document order, with its own text: the
 * loader's markup, minus whitespace.
 */
function outline(root: Element): string[] {
  return [root, ...Array.from(root.querySelectorAll('*'))].map((el) => {
    const attrs = GEOMETRY.map((a) => el.getAttribute(a))
      .filter((v) => v !== null)
      .join(',');
    const text = Array.from(el.childNodes, (n) => (n.nodeType === 3 ? n.textContent?.trim() : ''))
      .join('')
      .trim();
    return `${el.tagName.toLowerCase()}.${Array.from(el.classList).join('.')}[${attrs}]${text}`;
  });
}

afterEach(() => {
  vi.resetModules();
});

describe('PageSpinner', () => {
  it('takes over from the boot loader at once, words for screen readers included', async () => {
    const { PageSpinner } = await import('./PageSpinner');
    render(<PageSpinner />);
    const status = screen.getByRole('status');
    expect(status).toHaveAttribute('aria-live', 'polite');
    expect(status).toHaveTextContent('読み込み中…');
    expect(status).toHaveClass('tl-loader');
    // Right after boot: no fade-in delay (index.html's loader was already showing).
    expect(status).not.toHaveClass('tl-loader--delayed');
    // The mark is decoration: the words carry the meaning.
    expect(status.querySelector('.tl-loader__mark')).toHaveAttribute('aria-hidden', 'true');
  });

  it('fades in after a moment for later route loads', async () => {
    const { markBooted } = await import('@/lib/boot');
    const { PageSpinner } = await import('./PageSpinner');
    markBooted();
    render(<PageSpinner label="Loading…" />);
    expect(screen.getByRole('status')).toHaveClass('tl-loader--delayed');
    expect(screen.getByRole('status')).toHaveTextContent('Loading…');
  });

  it('draws the Meeting Loop from the logo: two halves, each an arc and its dot, no tile', async () => {
    const { MeetingLoop } = await import('./PageSpinner');
    const { LogoMark } = await import('./Logo');
    const { container } = render(<MeetingLoop />);
    expect(container.querySelector('rect')).toBeNull();
    const halves = container.querySelectorAll('.tl-loop__half');
    expect(Array.from(halves, (h) => h.classList[1])).toEqual([
      'tl-loop__half--a',
      'tl-loop__half--b',
    ]);
    // The very geometry of LogoMark, so the joined pose is the logo itself.
    const logo = render(<LogoMark />).container;
    const paths = (root: Element) =>
      Array.from(root.querySelectorAll('path'), (p) => p.getAttribute('d'));
    expect(paths(container)).toEqual(paths(logo));
    for (const half of halves) {
      expect(half.querySelectorAll('.tl-loop__arc')).toHaveLength(1);
      expect(half.querySelectorAll('.tl-loop__dot')).toHaveLength(1);
    }
  });

  it('signs the loader with the brand caption, hidden from screen readers', async () => {
    const { PageSpinner } = await import('./PageSpinner');
    const { commonCopy } = await import('@/lib/commonCopy');
    render(<PageSpinner />);
    const caption = document.querySelector('.tl-loader__caption');
    expect(caption).toHaveAttribute('aria-hidden', 'true');
    expect(caption).toHaveTextContent('TeachLoop.com');
    expect(caption).toHaveTextContent('Peer Teaching');
    // Only the loading words are read out; they sit in the visually hidden label.
    const status = screen.getByRole('status');
    expect(status.textContent).toBe(`TeachLoop.comPeer Teaching${commonCopy.loading}`);
    expect(status.querySelector('.tl-loader__label')?.textContent).toBe(commonCopy.loading);
  });

  it('index.html paints exactly the same loop and caption before the app loads', async () => {
    const boot = new DOMParser().parseFromString(indexHtml, 'text/html');
    const bootMark = boot.querySelector('#tl-boot .tl-loader__mark');
    if (!bootMark) throw new Error('index.html has no boot loader');
    // Beside #root, not inside it: React never replaces it mid-turn (lib/boot.ts lets it go).
    expect(boot.getElementById('root')?.children).toHaveLength(0);
    const { MeetingLoop, LoaderCaption } = await import('./PageSpinner');
    const mark = render(<MeetingLoop />).container.firstElementChild;
    const caption = render(<LoaderCaption />).container.firstElementChild;
    const bootCaption = boot.querySelector('#tl-boot .tl-loader__caption');
    if (!mark || !caption || !bootCaption) throw new Error('no loader parts');
    expect(outline(bootMark)).toEqual(outline(mark));
    expect(outline(bootCaption)).toEqual(outline(caption));
    // Stack order: loop, caption, then the screen-reader words (both languages at boot).
    const stack = boot.querySelector('#tl-boot .tl-loader__stack');
    expect(Array.from(stack?.children ?? [], (el) => el.classList[0])).toEqual([
      'tl-loader__mark',
      'tl-loader__caption',
      'tl-loader__label',
      'tl-loader__label',
    ]);
    expect(bootMark.getAttribute('aria-hidden')).toBe('true');
  });
});
