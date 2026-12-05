import {
  Accessibility,
  AppWindow,
  ArrowLeftRight,
  BookOpenText,
  FileCheck,
  Gauge,
  KeyRound,
  LayoutGrid,
  MemoryStick,
  Package,
  Rocket,
  Ruler,
  Server,
  ShieldCheck,
  SquareFunction,
  Terminal,
  TextCursorInput,
  Timer,
  UsersRound,
  type LucideIcon,
} from 'lucide-react';
import { useEffect } from 'react';
import { Logo } from '@/components/Logo';
import { useLang } from '@/lib/i18n';
import {
  CardsBlock,
  ChapterSection,
  EditorialFooter,
  EditorialHeader,
  GuideSwitchLink,
  HeroWash,
  JumpBar,
  PageStyle,
  Paragraph,
  PdfLink,
  PrintToc,
  StepsBlock,
  TipBlock,
  TocSidebar,
} from '../editorial';
import { DEV_PDF_FILE, devPdfUrl, GUIDE_PATH } from '../guideConfig';
import { useActiveSection, usePrintMode, useScrollToTopOnEnter } from '../hooks';
import { devGuideCopy, type DevBlock, type DevChapter, type DevIcon } from './copy';
import { Diagram } from './diagrams';
import { diagramNumbers } from './logic';

const ICONS: Record<DevIcon, LucideIcon> = {
  browser: AppWindow,
  server: Server,
  memory: MemoryStick,
  deploy: Rocket,
  pure: SquareFunction,
  sync: ArrowLeftRight,
  slices: LayoutGrid,
  privacy: ShieldCheck,
  key: KeyRound,
  roles: UsersRound,
  limit: Gauge,
  input: TextCursorInput,
  output: FileCheck,
  coalesce: Timer,
  bundle: Package,
  shift: Ruler,
  a11y: Accessibility,
};

/**
 * The developer & architecture guide (`/guide/dev`): the user guide's editorial frame with
 * inline SVG diagrams instead of screenshots, and its own pre-generated A4 PDFs.
 */
export function DevGuidePage() {
  const lang = useLang();
  const c = devGuideCopy;
  // Passive effect: runs after App's layout effect, which sets the app-wide title.
  useEffect(() => {
    document.title = c.documentTitle;
  }, [lang, c]);
  // Forces the light theme while printing; diagrams are vectors, so nothing else to load.
  usePrintMode();
  useScrollToTopOnEnter();
  const ids = c.chapters.map((ch) => ch.id);
  const active = useActiveSection(ids);
  const numbers = diagramNumbers(c.chapters);
  const toc = { toc: c.toc, aria: c.tocAria };

  return (
    <div className="min-h-dvh print:min-h-0">
      <PageStyle footer={c.footer} />
      <EditorialHeader
        suffix={c.brandSuffix}
        actions={
          <>
            <GuideSwitchLink
              to={GUIDE_PATH}
              label={c.userGuide}
              icon={<BookOpenText className="size-4" aria-hidden="true" />}
            />
            <DevPdfLink compact />
          </>
        }
      />

      <JumpBar chapters={c.chapters} active={active} labels={toc} />

      <div className="safe-px mx-auto grid max-w-7xl gap-8 py-5 sm:py-8 lg:grid-cols-[14.5rem_minmax(0,1fr)] lg:py-10 xl:gap-12 print:block print:p-0">
        <TocSidebar
          chapters={c.chapters}
          active={active}
          labels={toc}
          footer={
            <>
              <DevPdfLink />
              <p className="mt-1.5 text-center text-xs text-muted">{c.pdfHint}</p>
            </>
          }
        />

        <main id="top" className="min-w-0 scroll-mt-24">
          <article className="overflow-hidden rounded-xl bg-surface shadow-card ring-1 ring-line print:overflow-visible print:rounded-none print:shadow-none print:ring-0">
            <Hero />
            {c.chapters.map((chapter, i) => (
              <Chapter
                key={chapter.id}
                chapter={chapter}
                index={i}
                firstDiagram={numbers[i] ?? []}
              />
            ))}
          </article>
          <EditorialFooter suffix={c.brandSuffix} backToTop={c.backToTop} />
        </main>
      </div>
    </div>
  );
}

function DevPdfLink({ compact = false }: { compact?: boolean }) {
  const lang = useLang();
  const c = devGuideCopy;
  return (
    <PdfLink
      href={devPdfUrl(lang)}
      file={DEV_PDF_FILE[lang]}
      label={c.pdf}
      short={c.pdfShort}
      compact={compact}
    />
  );
}

function Hero() {
  const c = devGuideCopy;
  return (
    <header className="relative overflow-hidden px-5 pt-9 pb-8 sm:px-10 sm:pt-12 lg:px-14 lg:pt-14 lg:pb-12 print:break-after-page print:px-0 print:pt-2">
      <HeroWash />
      <div className="relative">
        <p className="hidden print:mb-8 print:block">
          <Logo />
        </p>
        <p className="inline-flex items-center gap-2 rounded-full bg-surface px-3 py-1 text-xs font-extrabold text-brand-ink shadow-soft ring-1 ring-line sm:text-[13px] print:shadow-none">
          <Terminal className="size-4" aria-hidden="true" />
          {c.eyebrow}
        </p>
        <h1 className="mt-4 text-[1.75rem] leading-[1.25] font-extrabold tracking-tight text-ink sm:text-4xl lg:text-[2.75rem] print:text-[2.1rem]">
          <span className="block">{c.title.top}</span>
          <span className="block bg-linear-to-r from-brand to-mint bg-clip-text text-transparent">
            {c.title.bottom}
          </span>
        </h1>
        <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-ink-2 sm:text-base lg:text-lg print:text-sm">
          {c.lead}
        </p>
        <p className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 print:hidden">
          <span className="w-52">
            <DevPdfLink />
          </span>
          <span className="text-xs text-muted">{c.pdfHint}</span>
        </p>

        <dl className="mt-8 grid grid-cols-2 gap-3 sm:mt-10 sm:grid-cols-4 sm:gap-4 print:mt-8">
          {c.facts.map((fact) => (
            <div
              key={fact.label}
              className="rounded-lg bg-surface p-4 shadow-soft ring-1 ring-line sm:p-5 print:shadow-none"
            >
              <dt className="sr-only">{fact.label}</dt>
              <dd className="flex flex-col">
                <span className="tnum text-3xl leading-none font-extrabold tracking-tight text-brand-ink sm:text-4xl">
                  {fact.value}
                </span>
                <span className="mt-2 text-sm font-bold text-muted" aria-hidden="true">
                  {fact.label}
                </span>
              </dd>
            </div>
          ))}
        </dl>

        <PrintToc title={c.printToc} chapters={c.chapters} />
      </div>
    </header>
  );
}

function Chapter({
  chapter,
  index,
  firstDiagram,
}: {
  chapter: DevChapter;
  index: number;
  firstDiagram: readonly number[];
}) {
  return (
    <ChapterSection
      id={chapter.id}
      index={index}
      chapterNo={devGuideCopy.chapterNo(index + 1)}
      kicker={chapter.kicker}
      title={chapter.title}
      lead={chapter.lead}
    >
      {chapter.blocks.map((block, i) => (
        <Block key={i} block={block} number={firstDiagram[i] ?? 1} />
      ))}
    </ChapterSection>
  );
}

function Block({ block, number }: { block: DevBlock; number: number }) {
  const c = devGuideCopy;
  switch (block.kind) {
    case 'p':
      return <Paragraph text={block.text} />;
    case 'steps':
      return <StepsBlock items={block.items} dense />;
    case 'cards':
      return (
        <CardsBlock
          items={block.items.map((item) => {
            const Icon = ICONS[item.icon];
            return { icon: <Icon className="size-5" />, title: item.title, body: item.body };
          })}
          dense
        />
      );
    case 'tip':
      return (
        <TipBlock
          tone={block.tone}
          label={c.tipLabel[block.tone]}
          title={block.title}
          body={block.body}
          dense
        />
      );
    case 'diagram':
      return (
        <figure className="break-inside-avoid print:mx-auto print:w-[84%]">
          <div className="rounded-xl bg-surface shadow-soft ring-1 ring-line print:shadow-none">
            <div className="overflow-x-auto overscroll-x-contain p-3 sm:p-5 print:overflow-visible print:p-3">
              <Diagram name={block.diagram} />
            </div>
          </div>
          <figcaption className="mt-3 flex flex-wrap items-baseline gap-x-2.5 gap-y-1 text-sm leading-relaxed text-ink-2">
            <span className="tnum font-extrabold text-brand-ink">{c.figureNo(number)}</span>
            <span className="min-w-0 flex-1">{block.caption}</span>
            <span className="text-xs font-bold text-faint sm:hidden print:hidden">
              {c.scrollHint}
            </span>
          </figcaption>
        </figure>
      );
    case 'code':
      return (
        <div className="grid gap-3 sm:grid-cols-2 sm:gap-4">
          {block.groups.map((group) => (
            <section
              key={group.title}
              className="break-inside-avoid rounded-lg bg-surface-2 p-4 ring-1 ring-line sm:p-5 print:bg-white"
            >
              <h3 className="flex items-center gap-2 text-sm font-extrabold text-ink">
                <Terminal className="size-4 text-brand-ink" aria-hidden="true" />
                {group.title}
              </h3>
              <ul className="mt-3 grid gap-2.5">
                {group.lines.map((line) => (
                  <li key={line.cmd} className="min-w-0">
                    <code className="block rounded-md bg-surface px-3 py-2 font-mono text-[13px] leading-snug wrap-anywhere text-ink ring-1 ring-line">
                      <span className="mr-2 text-brand select-none" aria-hidden="true">
                        $
                      </span>
                      {line.cmd}
                    </code>
                    <span className="mt-1 block px-1 text-xs text-muted">{line.note}</span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      );
  }
}
