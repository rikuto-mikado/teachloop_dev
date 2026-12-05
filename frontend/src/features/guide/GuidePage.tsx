import { CodeXml } from 'lucide-react';
import { useEffect, type CSSProperties } from 'react';
import { Glyph } from '@/components/icons/Glyph';
import { Logo } from '@/components/Logo';
import { useLang } from '@/lib/i18n';
import {
  guideCopy,
  type GuideBlock,
  type GuideChapter,
  type GuideFigure as GuideFigureData,
} from './copy';
import {
  ARTICLE_PX,
  CardsBlock,
  ChapterSection,
  EditorialShell,
  FaqBlock,
  GuideSwitchLink,
  HeroWash,
  Paragraph,
  PdfLink,
  PrintToc,
  StepsBlock,
  TipBlock,
} from './editorial';
import { GuideFigure, ShotFrame } from './GuideFigure';
import { cn } from '@/lib/cn';
import { DEV_GUIDE_PATH, PDF_FILE, pdfUrl } from './guideConfig';
import { useActiveSection, usePrintMode, useScrollToTopOnEnter } from './hooks';
import { figureNumbers } from './logic';
import { SHOTS, type ShotMeta } from './shots';

/**
 * The public visual guide for teachers and schools (`/guide`): an editorial page built from
 * the app's own tokens, and the source of the downloadable A4 PDFs.
 */
export function GuidePage() {
  const lang = useLang();
  const c = guideCopy;
  // Passive effect: runs after App's layout effect, which sets the app-wide title.
  useEffect(() => {
    document.title = c.documentTitle;
  }, [lang, c]);
  const printing = usePrintMode();
  useScrollToTopOnEnter();
  const ids = c.chapters.map((ch) => ch.id);
  const active = useActiveSection(ids);
  const numbers = figureNumbers(c.chapters);
  const toc = { toc: c.toc, aria: c.tocAria };

  return (
    <EditorialShell
      footer={c.footer}
      suffix={c.brandSuffix}
      actions={
        <>
          <GuideSwitchLink
            to={DEV_GUIDE_PATH}
            label={c.forDevelopers}
            icon={<CodeXml className="size-4" aria-hidden="true" />}
          />
          <GuidePdfLink compact />
        </>
      }
      chapters={c.chapters}
      active={active}
      labels={toc}
      sidebarFooter={
        <>
          <GuidePdfLink />
          <p className="mt-1.5 text-center text-xs text-muted">{c.pdfHint}</p>
        </>
      }
      backToTop={c.backToTop}
    >
      <Hero />
      {c.chapters.map((chapter, i) => (
        <Chapter
          key={chapter.id}
          chapter={chapter}
          index={i}
          firstFigure={numbers[i] ?? []}
          printing={printing}
        />
      ))}
    </EditorialShell>
  );
}

function GuidePdfLink({ compact = false }: { compact?: boolean }) {
  const lang = useLang();
  const c = guideCopy;
  return (
    <PdfLink
      href={pdfUrl(lang)}
      file={PDF_FILE[lang]}
      label={c.pdf}
      short={c.pdfShort}
      compact={compact}
    />
  );
}

function Hero() {
  const c = guideCopy;
  return (
    <header
      className={cn(
        'relative overflow-hidden pt-8 pb-9 sm:pt-12 sm:pb-8 lg:pt-14 lg:pb-12 print:break-after-page print:pt-2',
        ARTICLE_PX,
      )}
    >
      <HeroWash />
      <div className="relative">
        <p className="hidden print:mb-8 print:block">
          <Logo />
        </p>
        <p className="inline-flex items-center gap-2 rounded-full bg-surface px-3 py-1 text-xs font-extrabold text-brand-ink shadow-soft ring-1 ring-line sm:text-[13px] print:shadow-none">
          <Glyph name="notebook" className="size-4" />
          {c.eyebrow}
        </p>
        <h1 className="mt-4 text-[1.75rem] leading-[1.3] font-extrabold tracking-tight [word-break:auto-phrase] text-ink sm:text-4xl sm:leading-[1.25] lg:text-[2.75rem] print:text-[2.1rem]">
          <span className="block">{c.title.top}</span>
          <span className="block bg-linear-to-r from-brand to-ok bg-clip-text text-transparent">
            {c.title.bottom}
          </span>
        </h1>
        <p className="mt-4 max-w-2xl text-[15px] leading-[1.8] text-ink-2 sm:text-base sm:leading-relaxed lg:text-lg print:text-sm">
          {c.lead}
        </p>
        <p className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2.5 sm:mt-5 print:hidden">
          {/* Phones: a full-width button within thumb reach; wider screens: a compact one. */}
          <span className="w-full sm:w-52">
            <GuidePdfLink />
          </span>
          <span className="text-xs text-muted">
            {c.pdfHint} · {c.shotsNote}
          </span>
        </p>

        <div className="relative mt-8 pr-[13%] sm:mt-10 print:mt-6 print:pr-[11%]">
          <ShotFrame shot="class" eager alt={c.chapters[4]?.title ?? ''} />
          <div className="absolute right-0 bottom-[-4%] w-[24%] max-w-56 print:bottom-0 print:w-[21%]">
            <ShotFrame shot="choose" eager alt={c.chapters[3]?.title ?? ''} />
          </div>
        </div>

        <PrintToc title={c.printToc} chapters={c.chapters} />
      </div>
    </header>
  );
}

function Chapter({
  chapter,
  index,
  firstFigure,
  printing,
}: {
  chapter: GuideChapter;
  index: number;
  firstFigure: readonly number[];
  printing: boolean;
}) {
  return (
    <ChapterSection
      id={chapter.id}
      index={index}
      chapterNo={guideCopy.chapterNo(index + 1)}
      kicker={chapter.kicker}
      title={chapter.title}
      lead={chapter.lead}
    >
      {chapter.blocks.map((block, i) => (
        <Block key={i} block={block} firstFigure={firstFigure[i] ?? 1} eager={printing} />
      ))}
    </ChapterSection>
  );
}

function Block({
  block,
  firstFigure,
  eager,
}: {
  block: GuideBlock;
  firstFigure: number;
  eager: boolean;
}) {
  const c = guideCopy;
  switch (block.kind) {
    case 'p':
      return <Paragraph text={block.text} />;
    case 'figure':
      return <GuideFigure figure={block.figure} number={firstFigure} eager={eager} />;
    case 'row':
      return <FigureRow figures={block.figures} firstFigure={firstFigure} eager={eager} />;
    case 'steps':
      return <StepsBlock items={block.items} />;
    case 'cards':
      return (
        <CardsBlock
          items={block.items.map((item) => ({
            icon: <Glyph name={item.glyph} className="size-5.5" />,
            title: item.title,
            body: item.body,
          }))}
        />
      );
    case 'tip':
      return (
        <TipBlock
          tone={block.tone}
          label={c.tipLabel[block.tone]}
          title={block.title}
          body={block.body}
        />
      );
    case 'faq':
      return <FaqBlock items={block.items} />;
  }
}

/**
 * Figures side by side. Wider screens: one row, sized so the pictures share a height (each
 * takes width in proportion to its aspect ratio). Phones: two phone screens fit as a pair
 * (each about the size of a thumb-scrolled feed card); a mix of shapes becomes a swipeable
 * strip, each sized by its kind so a phone screen never towers over the text.
 */
function FigureRow({
  figures,
  firstFigure,
  eager,
}: {
  figures: readonly GuideFigureData[];
  firstFigure: number;
  eager: boolean;
}) {
  const lang = useLang();
  const metas = figures.map((f) => SHOTS[lang][f.shot]);
  const pair = figures.length === 2 && metas.every((m) => m.kind === 'phone');
  return (
    <div
      className={cn(
        'flex sm:mx-0 sm:items-start sm:gap-6 sm:overflow-visible sm:px-0 sm:pb-0 print:gap-5',
        pair
          ? 'gap-3'
          : '-mx-5 snap-x snap-mandatory scroll-px-5 gap-4 overflow-x-auto overscroll-x-contain px-5 pb-2 sm:snap-none',
      )}
    >
      {figures.map((figure, i) => {
        const meta = metas[i];
        if (!meta) return null;
        const style = { '--ratio': rowShare(meta) } as CSSProperties;
        return (
          <GuideFigure
            key={figure.shot}
            figure={figure}
            number={firstFigure + i}
            eager={eager}
            className={cn(
              'sm:w-auto sm:max-w-none sm:min-w-0 sm:[flex:var(--ratio)_1_0%] sm:shrink',
              pair
                ? 'min-w-0 flex-1'
                : cn('shrink-0 snap-start', meta.kind === 'phone' ? 'w-[52%] max-w-56' : 'w-[84%]'),
            )}
            style={style}
          />
        );
      })}
    </div>
  );
}

/**
 * A figure's share of a row's width. Pure aspect ratio makes pictures equally tall, but a
 * phone beside a wide card would shrink to a sliver: phones get a floor, cards a ceiling.
 */
function rowShare(meta: ShotMeta): number {
  const ratio = meta.w / meta.h;
  if (meta.kind === 'phone') return Math.max(ratio, 0.6);
  if (meta.kind === 'crop') return Math.min(ratio, 1.15);
  return ratio;
}
