import { ArrowUp, ChevronDown, Download, Info, Lightbulb } from 'lucide-react';
import { useEffect, useId, useRef, useState, type CSSProperties } from 'react';
import { Glyph } from '@/components/icons/Glyph';
import { LanguageSwitch } from '@/components/LanguageSwitch';
import { Logo } from '@/components/Logo';
import { ThemeSwitch } from '@/components/ThemeSwitch';
import { cn } from '@/lib/cn';
import { useLang } from '@/lib/i18n';
import { guideCopy, type GuideBlock, type GuideChapter } from './copy';
import { GuideFigure, ShotFrame } from './GuideFigure';
import { PDF_FILE, pdfUrl } from './guideConfig';
import { useActiveSection, useNoIndex, usePrintMode } from './hooks';
import { figureNumbers } from './logic';
import { SHOTS, type ShotMeta } from './shots';

/**
 * The unlisted visual guide for teachers and schools (`/guide/<slug>`): an editorial page
 * built from the app's own tokens, and the source of the downloadable A4 PDFs.
 */
export function GuidePage() {
  const lang = useLang();
  const c = guideCopy;
  useNoIndex();
  // Passive effect: runs after App's layout effect, which sets the app-wide title.
  useEffect(() => {
    document.title = c.documentTitle;
  }, [lang, c]);
  const printing = usePrintMode();
  const ids = c.chapters.map((ch) => ch.id);
  const active = useActiveSection(ids);
  const numbers = figureNumbers(c.chapters);

  return (
    <div className="min-h-dvh print:min-h-0">
      <PageStyle footer={c.footer} />
      <header className="glass-bar safe-px sticky top-0 z-30 border-b border-line print:hidden">
        <div className="mx-auto flex h-14 max-w-7xl items-center gap-3 sm:h-16">
          <a
            href="#top"
            className="flex min-w-0 items-center gap-2.5 rounded-md"
            aria-label={c.backToTop}
          >
            <Logo />
            <span className="hidden h-5 w-px bg-line-strong sm:block" aria-hidden="true" />
            <span className="hidden truncate text-sm font-bold text-muted sm:block">
              {c.brandSuffix}
            </span>
          </a>
          <span className="ml-auto flex items-center gap-2">
            <PdfLink compact />
            <ThemeSwitch className="size-8 sm:size-9" />
            <LanguageSwitch className="h-8 sm:h-9" />
          </span>
        </div>
      </header>

      <JumpBar chapters={c.chapters} active={active} />

      <div className="safe-px mx-auto grid max-w-7xl gap-8 py-5 sm:py-8 lg:grid-cols-[14.5rem_minmax(0,1fr)] lg:py-10 xl:gap-12 print:block print:p-0">
        <aside className="hidden lg:block print:hidden">
          <nav
            aria-label={c.tocAria}
            className="glass sticky top-24 max-h-[calc(100dvh-7rem)] overflow-y-auto rounded-xl p-3"
          >
            <p className="px-2.5 pt-1 pb-2 text-xs font-extrabold tracking-wider text-muted uppercase">
              {c.toc}
            </p>
            <TocList chapters={c.chapters} active={active} />
            <div className="mt-3 border-t border-line px-1 pt-3">
              <PdfLink />
              <p className="mt-1.5 text-center text-xs text-muted">{c.pdfHint}</p>
            </div>
          </nav>
        </aside>

        <main id="top" className="min-w-0 scroll-mt-24">
          <article className="overflow-hidden rounded-xl bg-surface shadow-card ring-1 ring-line print:overflow-visible print:rounded-none print:shadow-none print:ring-0">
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
          </article>
          <footer className="flex flex-wrap items-center justify-between gap-3 px-1 py-8 text-sm text-muted print:hidden">
            <span className="flex items-center gap-2">
              <Logo size="sm" />
              <span>{c.brandSuffix}</span>
            </span>
            <a
              href="#top"
              className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 font-bold text-ink-2 hover:text-ink"
            >
              <ArrowUp className="size-4" aria-hidden="true" />
              {c.backToTop}
            </a>
          </footer>
        </main>
      </div>
    </div>
  );
}

/**
 * A4 pages with a running footer, and print-only fixes. Only while the guide is mounted, so the class summary's
 * own printing elsewhere in the app is untouched.
 */
function PageStyle({ footer }: { footer: string }) {
  const css = `@page { size: A4 portrait; margin: 14mm 14mm 16mm;
  @bottom-left { content: ${JSON.stringify(footer)}; font: 600 8pt 'Inter','Noto Sans JP',sans-serif; color: #6b7280; }
  @bottom-right { content: counter(page) " / " counter(pages); font: 600 8pt 'Inter',sans-serif; color: #6b7280; } }
@media print {
  /* Chrome's PDF output turns gradient-clipped text into a masked image (boxes on paper). */
  .bg-clip-text { background: none !important; -webkit-background-clip: border-box !important;
    background-clip: border-box !important; color: var(--color-brand-ink) !important; }
}`;
  return <style>{css}</style>;
}

function PdfLink({ compact = false }: { compact?: boolean }) {
  const lang = useLang();
  const c = guideCopy;
  return (
    <a
      href={pdfUrl(lang)}
      download={PDF_FILE[lang]}
      className={cn(
        'inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full bg-brand font-bold text-white shadow-soft transition-colors duration-(--duration-fast) hover:bg-brand-strong dark:text-canvas',
        compact ? 'h-8 px-3 text-[13px] sm:h-9 sm:px-4 sm:text-sm' : 'h-10 w-full px-4 text-sm',
      )}
    >
      <Download className="size-4" aria-hidden="true" />
      {compact ? (
        <>
          <span className="sm:hidden">{c.pdfShort}</span>
          <span className="max-sm:hidden">{c.pdf}</span>
        </>
      ) : (
        c.pdf
      )}
    </a>
  );
}

function TocList({
  chapters,
  active,
  onPick,
}: {
  chapters: readonly GuideChapter[];
  active: string;
  onPick?: () => void;
}) {
  return (
    <ol className="grid gap-0.5">
      {chapters.map((ch, i) => {
        const current = ch.id === active;
        return (
          <li key={ch.id}>
            <a
              href={`#${ch.id}`}
              onClick={onPick}
              aria-current={current ? 'location' : undefined}
              className={cn(
                'flex items-start gap-2.5 rounded-md px-2.5 py-2 text-sm leading-snug transition-colors duration-(--duration-fast)',
                current
                  ? 'bg-brand-soft font-extrabold text-brand-ink'
                  : 'font-semibold text-ink-2 hover:bg-surface-2 hover:text-ink',
              )}
            >
              <span
                className={cn(
                  'tnum grid size-5 shrink-0 place-items-center rounded-full text-[11px] font-extrabold',
                  current ? 'bg-brand text-white dark:text-canvas' : 'bg-surface-2 text-muted',
                )}
              >
                {i + 1}
              </span>
              <span className="min-w-0">{ch.kicker}</span>
            </a>
          </li>
        );
      })}
    </ol>
  );
}

/** Phones and tablets: the contents fold into a bar under the header. */
function JumpBar({ chapters, active }: { chapters: readonly GuideChapter[]; active: string }) {
  const c = guideCopy;
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const ref = useRef<HTMLDivElement>(null);
  const index = Math.max(
    0,
    chapters.findIndex((ch) => ch.id === active),
  );
  const current = chapters[index];

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onDown = (e: PointerEvent) => {
      if (e.target instanceof Node && !ref.current?.contains(e.target)) setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', onDown);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', onDown);
    };
  }, [open]);

  return (
    <div
      ref={ref}
      className="glass-bar safe-px sticky top-14 z-20 border-b border-line sm:top-16 lg:hidden print:hidden"
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((v) => !v)}
        className="mx-auto flex h-11 w-full max-w-7xl items-center gap-2.5 text-left text-sm"
      >
        <span className="shrink-0 text-xs font-extrabold tracking-wider text-muted uppercase">
          {c.toc}
        </span>
        <span className="tnum grid size-5 shrink-0 place-items-center rounded-full bg-brand text-[11px] font-extrabold text-white dark:text-canvas">
          {index + 1}
        </span>
        <span className="min-w-0 flex-1 truncate font-bold text-ink">{current?.kicker}</span>
        <ChevronDown
          className={cn(
            'size-4 shrink-0 text-muted transition-transform duration-(--duration-fast)',
            open && 'rotate-180',
          )}
          aria-hidden="true"
        />
      </button>
      <nav
        id={panelId}
        aria-label={c.tocAria}
        hidden={!open}
        className="glass-strong absolute inset-x-3 top-full mt-1.5 max-h-[70dvh] overflow-y-auto rounded-lg p-2 sm:inset-x-6"
      >
        <TocList chapters={chapters} active={active} onPick={() => setOpen(false)} />
      </nav>
    </div>
  );
}

function Hero() {
  const c = guideCopy;
  return (
    <header className="relative overflow-hidden px-5 pt-9 pb-8 sm:px-10 sm:pt-12 lg:px-14 lg:pt-14 lg:pb-12 print:break-after-page print:px-0 print:pt-2">
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(48rem_26rem_at_0%_0%,var(--color-brand-soft),transparent_70%),radial-gradient(40rem_24rem_at_100%_10%,var(--color-ok-soft),transparent_70%)] opacity-90 print:hidden"
        aria-hidden="true"
      />
      <div className="relative">
        <p className="hidden print:mb-8 print:block">
          <Logo />
        </p>
        <p className="inline-flex items-center gap-2 rounded-full bg-surface px-3 py-1 text-xs font-extrabold text-brand-ink shadow-soft ring-1 ring-line sm:text-[13px] print:shadow-none">
          <Glyph name="notebook" className="size-4" />
          {c.eyebrow}
        </p>
        <h1 className="mt-4 text-[1.75rem] leading-[1.25] font-extrabold tracking-tight text-ink sm:text-4xl lg:text-[2.75rem] print:text-[2.1rem]">
          <span className="block">{c.title.top}</span>
          <span className="block bg-linear-to-r from-brand to-ok bg-clip-text text-transparent">
            {c.title.bottom}
          </span>
        </h1>
        <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-ink-2 sm:text-base lg:text-lg print:text-sm">
          {c.lead}
        </p>
        <p className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 print:hidden">
          <span className="w-52">
            <PdfLink />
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

        {/* The PDF's cover lists the chapters (on screen, the sidebar does). */}
        <div className="mt-10 hidden break-inside-avoid print:block">
          <p className="mb-3 text-xs font-extrabold tracking-wider text-muted uppercase">
            {c.printToc}
          </p>
          <ol className="grid grid-cols-2 gap-x-8 gap-y-2 text-[13px] leading-snug">
            {c.chapters.map((ch, i) => (
              <li key={ch.id} className="flex gap-2">
                <span className="tnum w-5 shrink-0 font-extrabold text-brand-ink">{i + 1}</span>
                <span className="min-w-0">
                  <span className="block font-bold text-ink">{ch.kicker}</span>
                  <span className="block text-muted">{ch.title}</span>
                </span>
              </li>
            ))}
          </ol>
        </div>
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
  const c = guideCopy;
  const headingId = `${chapter.id}-title`;
  return (
    <section
      id={chapter.id}
      aria-labelledby={headingId}
      className={cn(
        'scroll-mt-28 border-t border-line px-5 py-10 sm:px-10 sm:py-12 lg:scroll-mt-24 lg:px-14 lg:py-14',
        'print:border-0 print:px-0 print:py-0',
        index > 0 && 'print:break-before-page',
      )}
    >
      <div className="break-after-avoid">
        <p className="flex items-center gap-2.5 text-[13px] font-extrabold text-brand-ink">
          <span className="tnum grid size-7 place-items-center rounded-lg bg-brand text-sm text-white shadow-soft dark:text-canvas print:shadow-none">
            {index + 1}
          </span>
          <span className="tracking-wide">{c.chapterNo(index + 1)}</span>
          <span className="h-px w-6 bg-line-strong" aria-hidden="true" />
          <span>{chapter.kicker}</span>
        </p>
        <h2
          id={headingId}
          className="mt-3 text-2xl leading-snug font-extrabold tracking-tight text-ink sm:text-[1.875rem] print:text-[1.6rem]"
        >
          {chapter.title}
        </h2>
        <p className="mt-3 max-w-3xl text-[15px] leading-relaxed text-ink-2 sm:text-base print:text-sm">
          {chapter.lead}
        </p>
      </div>
      <div className="mt-8 grid gap-9 sm:gap-11 print:mt-6 print:gap-7">
        {chapter.blocks.map((block, i) => (
          <Block key={i} block={block} firstFigure={firstFigure[i] ?? 1} eager={printing} />
        ))}
      </div>
    </section>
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
  const lang = useLang();
  const c = guideCopy;
  switch (block.kind) {
    case 'p':
      return <p className="max-w-3xl leading-relaxed text-ink-2">{block.text}</p>;
    case 'figure':
      return <GuideFigure figure={block.figure} number={firstFigure} eager={eager} />;
    case 'row':
      return (
        // Phones: a swipeable strip. Wider: side by side, sized so the pictures share a
        // height (each takes width in proportion to its aspect ratio).
        <div className="-mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-2 sm:mx-0 sm:snap-none sm:items-start sm:gap-6 sm:overflow-visible sm:px-0 sm:pb-0 print:gap-5">
          {block.figures.map((figure, i) => {
            const style = { '--ratio': rowShare(SHOTS[lang][figure.shot]) } as CSSProperties;
            return (
              <GuideFigure
                key={figure.shot}
                figure={figure}
                number={firstFigure + i}
                eager={eager}
                className="w-[76%] max-w-80 shrink-0 snap-center sm:w-auto sm:max-w-none sm:min-w-0 sm:[flex:var(--ratio)_1_0%]"
                style={style}
              />
            );
          })}
        </div>
      );
    case 'steps':
      return (
        <ol className="grid gap-3 sm:grid-cols-2 sm:gap-4">
          {block.items.map((item, i) => (
            <li
              key={item.title}
              className="flex break-inside-avoid gap-3.5 rounded-lg bg-surface-2 p-4 ring-1 ring-line sm:p-5 print:bg-white"
            >
              <span className="tnum grid size-8 shrink-0 place-items-center rounded-full bg-surface text-sm font-extrabold text-brand-ink shadow-soft ring-1 ring-line print:shadow-none">
                {i + 1}
              </span>
              <span className="min-w-0">
                <span className="block font-extrabold text-ink">{item.title}</span>
                <span className="mt-1 block text-sm leading-relaxed text-ink-2">{item.body}</span>
              </span>
            </li>
          ))}
        </ol>
      );
    case 'cards':
      return (
        <ul
          className={cn(
            'grid gap-3 sm:gap-4',
            block.items.length % 3 === 0 ? 'sm:grid-cols-3' : 'sm:grid-cols-2',
          )}
        >
          {block.items.map((item) => (
            <li
              key={item.title}
              className="break-inside-avoid rounded-lg bg-surface p-4 shadow-soft ring-1 ring-line sm:p-5 print:shadow-none"
            >
              <span className="grid size-10 place-items-center rounded-lg bg-brand-soft text-brand-ink">
                <Glyph name={item.glyph} className="size-5.5" />
              </span>
              <span className="mt-3 block font-extrabold text-ink">{item.title}</span>
              <span className="mt-1 block text-sm leading-relaxed text-ink-2">{item.body}</span>
            </li>
          ))}
        </ul>
      );
    case 'tip': {
      const Icon = block.tone === 'tip' ? Lightbulb : Info;
      return (
        <aside
          className={cn(
            'flex break-inside-avoid gap-3.5 rounded-lg p-4 ring-1 sm:p-5',
            block.tone === 'tip'
              ? 'bg-ok-soft ring-ok/25 print:bg-white'
              : 'bg-unsure-soft ring-unsure/25 print:bg-white',
          )}
        >
          <Icon
            className={cn(
              'mt-0.5 size-5 shrink-0',
              block.tone === 'tip' ? 'text-ok-ink' : 'text-unsure-ink',
            )}
            aria-hidden="true"
          />
          <span className="min-w-0">
            <span
              className={cn(
                'block text-xs font-extrabold tracking-wider uppercase',
                block.tone === 'tip' ? 'text-ok-ink' : 'text-unsure-ink',
              )}
            >
              {c.tipLabel[block.tone]}
            </span>
            <span className="mt-1 block font-extrabold text-ink">{block.title}</span>
            <span className="mt-1 block text-sm leading-relaxed text-ink-2">{block.body}</span>
          </span>
        </aside>
      );
    }
    case 'faq':
      return (
        <dl className="grid gap-3">
          {block.items.map((item) => (
            <div
              key={item.q}
              className="break-inside-avoid rounded-lg bg-surface-2 p-4 ring-1 ring-line sm:p-5 print:bg-white"
            >
              <dt className="flex gap-2.5 font-extrabold text-ink">
                <span className="text-brand-ink" aria-hidden="true">
                  Q
                </span>
                {item.q}
              </dt>
              <dd className="mt-1.5 flex gap-2.5 text-sm leading-relaxed text-ink-2">
                <span className="font-extrabold text-ok-ink" aria-hidden="true">
                  A
                </span>
                {item.a}
              </dd>
            </div>
          ))}
        </dl>
      );
  }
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
