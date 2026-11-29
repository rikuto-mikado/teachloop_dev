import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Glyph, MoodFace } from './Glyph';
import { GLYPHS, type GlyphName } from './glyphs';
import { glyphMarkup, moodMarkup } from './markup';

describe('TeachLoop Glyphs', () => {
  it('renders every glyph, decorative unless labelled', () => {
    for (const name of Object.keys(GLYPHS) as GlyphName[]) {
      const { container, unmount } = render(<Glyph name={name} />);
      const svg = container.querySelector('svg');
      expect(svg?.getAttribute('aria-hidden')).toBe('true');
      expect(svg?.children.length).toBeGreaterThan(0);
      unmount();
    }
    const { getByRole } = render(<Glyph name="check" label="完了" />);
    expect(getByRole('img', { name: '完了' })).toBeInTheDocument();
  });

  it('draws the three understanding characters', () => {
    for (const mood of ['ok', 'unsure', 'help'] as const) {
      const { container, unmount } = render(<MoodFace mood={mood} />);
      expect(container.querySelectorAll('svg > *').length).toBeGreaterThan(4);
      unmount();
    }
  });

  it('produces standalone SVG markup for canvas images', () => {
    expect(glyphMarkup('party', '#4f46e5')).toMatch(
      /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/,
    );
    expect(moodMarkup('help')).toContain('#e37400');
  });
});
