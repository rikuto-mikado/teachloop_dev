import type { Lang } from '@/lib/i18n';

/**
 * The three fixed demo questions. Kept apart from the dialogue content so the host console
 * can seed a demo room without loading the simulated class (`demoBots` is lazy-loaded).
 */
const DEMO_PLAN = {
  ja: [
    '数学I 教科書p.42 問題5を解こう',
    '地震に備えて避難グッズをそろえる大切さを考えよう',
    '現代文 p.118 筆者の心理描写の一文を探そう',
  ],
  en: [
    'Math: textbook p.42, solve problem 5',
    'Why an earthquake emergency kit matters',
    'Reading p.118: a line showing feelings',
  ],
} as const satisfies Record<Lang, readonly [string, string, string]>;

/** The three fixed demo questions, in the demo's language. */
export function demoPlan(lang: Lang): readonly string[] {
  return DEMO_PLAN[lang];
}

/**
 * Which demo question a title is, and in which language it was written (bots talk in the
 * question's language, whatever the UI language is). null = a question of the teacher's own.
 */
export function demoQuestion(title: string): { index: 0 | 1 | 2; lang: Lang } | null {
  for (const lang of ['ja', 'en'] as const) {
    const index = DEMO_PLAN[lang].findIndex((q) => q === title);
    if (index === 0 || index === 1 || index === 2) return { index, lang };
  }
  return null;
}
