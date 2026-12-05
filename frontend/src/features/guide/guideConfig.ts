import type { Lang } from '@/lib/i18n';

/**
 * The visual guide lives at an unlisted URL: nothing in the app links to it, the page asks
 * search engines not to index it (and the static host sends `X-Robots-Tag` for `/guide/*`).
 * The slug only keeps it out of guesswork; it is not a secret.
 */
export const GUIDE_SLUG = 'handbook-7q3m9x';
export const GUIDE_PATH = `/guide/${GUIDE_SLUG}`;

/** Screenshots and PDFs: static files under `public/`, never in the JS bundle. */
const ASSETS = `/guide/${GUIDE_SLUG}`;

export function shotUrl(lang: Lang, name: string): string {
  return `${ASSETS}/${lang}/${name}.webp`;
}

export const PDF_FILE: Record<Lang, string> = {
  ja: 'TeachLoop-Guide-JA.pdf',
  en: 'TeachLoop-Guide-EN.pdf',
};

export function pdfUrl(lang: Lang): string {
  return `${ASSETS}/${PDF_FILE[lang]}`;
}
