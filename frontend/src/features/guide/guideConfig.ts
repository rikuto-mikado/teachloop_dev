import type { Lang } from '@/lib/i18n';

/** The public visual guide for teachers and schools (linked from the landing footer). */
export const GUIDE_PATH = '/guide';

/** Screenshots and PDFs: static files under `public/guide/`, never in the JS bundle. */
const ASSETS = GUIDE_PATH;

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

/** The developer & architecture guide: a sub-page of the guide, with its own PDFs. */
export const DEV_GUIDE_PATH = `${GUIDE_PATH}/dev`;

export const DEV_PDF_FILE: Record<Lang, string> = {
  ja: 'TeachLoop-Architecture-JA.pdf',
  en: 'TeachLoop-Architecture-EN.pdf',
};

export function devPdfUrl(lang: Lang): string {
  return `${ASSETS}/${DEV_PDF_FILE[lang]}`;
}
