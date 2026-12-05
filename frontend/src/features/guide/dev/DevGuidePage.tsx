import {
  Accessibility,
  AppWindow,
  ArrowLeftRight,
  BookOpenText,
  Check,
  Copy,
  FileCheck,
  Gauge,
  KeyRound,
  LayoutGrid,
  Maximize2,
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
import { useEffect, useState } from 'react';
import { Logo } from '@/components/Logo';
import { cn } from '@/lib/cn';
import { useLang } from '@/lib/i18n';
import { PHONE_QUERY, useMediaQuery } from '@/lib/useMediaQuery';
import {
  ARTICLE_PX,
  CardsBlock,
  ChapterSection,
  EditorialShell,
  GuideSwitchLink,
  HeroWash,
  Paragraph,
  PdfLink,
  PrintToc,
  StepsBlock,
  TipBlock,
} from '../editorial';
import { FigureViewer } from '../FigureViewer';
import { DEV_PDF_FILE, devPdfUrl, GUIDE_PATH } from '../guideConfig';
import { useActiveSection, usePrintMode, useScrollToTopOnEnter } from '../hooks';
import {
  devGuideCopy,
  type DevBlock,
  type DevChapter,
  type DevIcon,
  type DiagramName,
} from './copy';
import { Diagram } from './diagrams';
import { diagramNumbers, WIDE_SIZE } from './logic';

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
  // Forces the light theme while printing (and the wide diagrams, even from a phone).
  const printing = usePrintMode();
  useScrollToTopOnEnter();
  const ids = c.chapters.map((ch) => ch.id);
  const active = useActiveSection(ids);
  const numbers = diagramNumbers(c.chapters);
  const toc = { toc: c.toc, aria: c.tocAria };

  return (
    <EditorialShell
      footer={c.footer}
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
      chapters={c.chapters}
      active={active}
      labels={toc}
      sidebarFooter={
        <>
          <DevPdfLink />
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
          firstDiagram={numbers[i] ?? []}
          printing={printing}
        />
      ))}
    </EditorialShell>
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
          <Terminal className="size-4" aria-hidden="true" />
          {c.eyebrow}
        </p>
        <h1 className="mt-4 text-[1.75rem] leading-[1.3] font-extrabold tracking-tight [word-break:auto-phrase] text-ink sm:text-4xl sm:leading-[1.25] lg:text-[2.75rem] print:text-[2.1rem]">
          <span className="block">{c.title.top}</span>
          <span className="block bg-linear-to-r from-brand to-mint bg-clip-text text-transparent">
            {c.title.bottom}
          </span>
        </h1>
        <p className="mt-4 max-w-2xl text-[15px] leading-[1.8] text-ink-2 sm:text-base sm:leading-relaxed lg:text-lg print:text-sm">
          {c.lead}
        </p>
        <p className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2.5 sm:mt-5 print:hidden">
          {/* Phones: a full-width button within thumb reach; wider screens: a compact one. */}
          <span className="w-full sm:w-52">
            <DevPdfLink />
          </span>
          <span className="text-xs text-muted">{c.pdfHint}</span>
        </p>

        <dl className="mt-8 grid grid-cols-2 gap-2.5 sm:mt-10 sm:grid-cols-4 sm:gap-4 print:mt-8">
          {c.facts.map((fact) => (
            <div
              key={fact.label}
              className="rounded-lg bg-surface px-4 py-3.5 shadow-soft ring-1 ring-line sm:p-5 print:shadow-none"
            >
              <dt className="sr-only">{fact.label}</dt>
              <dd className="flex flex-col">
                <span className="tnum text-3xl leading-none font-extrabold tracking-tight text-brand-ink sm:text-4xl">
                  {fact.value}
                </span>
                <span
                  className="mt-2 text-[13px] font-bold text-muted max-sm:leading-snug sm:text-sm"
                  aria-hidden="true"
                >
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
  printing,
}: {
  chapter: DevChapter;
  index: number;
  firstDiagram: readonly number[];
  printing: boolean;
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
        <Block key={i} block={block} number={firstDiagram[i] ?? 1} printing={printing} />
      ))}
    </ChapterSection>
  );
}

function Block({
  block,
  number,
  printing,
}: {
  block: DevBlock;
  number: number;
  printing: boolean;
}) {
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
        <DiagramFigure
          name={block.diagram}
          caption={block.caption}
          portraitCaption={block.portraitCaption}
          number={number}
          printing={printing}
        />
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
                  <CommandLine key={line.cmd} cmd={line.cmd} note={line.note} />
                ))}
              </ul>
            </section>
          ))}
        </div>
      );
  }
}

/**
 * A diagram plate. Phones get the diagram's portrait layout (drawn for a narrow screen, so
 * its labels print at about their real size) on an edge-to-edge plate; every screen can open
 * the full wide diagram in the zoom viewer. Paper always gets the wide one.
 */
function DiagramFigure({
  name,
  caption,
  portraitCaption,
  number,
  printing,
}: {
  name: DiagramName;
  caption: string;
  portraitCaption?: string | undefined;
  number: number;
  printing: boolean;
}) {
  const c = devGuideCopy;
  const phone = useMediaQuery(PHONE_QUERY);
  const [open, setOpen] = useState(false);
  // Mounted on first use only, then kept so the closing animation can play.
  const [viewed, setViewed] = useState(false);
  const size = WIDE_SIZE[name];
  const portrait = phone && !printing;
  return (
    <figure className="break-inside-avoid print:mx-auto print:w-[84%]">
      <div className="-mx-5 border-y border-line bg-surface px-2.5 py-4 sm:mx-0 sm:rounded-xl sm:border-0 sm:p-5 sm:shadow-soft sm:ring-1 sm:ring-line print:mx-0 print:rounded-xl print:p-3 print:shadow-none print:ring-1">
        <Diagram name={name} layout={portrait ? 'portrait' : 'wide'} />
      </div>
      <figcaption className="mt-3 flex flex-wrap items-start gap-x-2.5 gap-y-3 text-sm leading-relaxed text-ink-2">
        <span className="tnum font-extrabold text-brand-ink">{c.figureNo(number)}</span>
        <span className="min-w-0 flex-1 basis-48">
          {portrait ? (portraitCaption ?? caption) : caption}
        </span>
        <button
          type="button"
          onClick={() => {
            setViewed(true);
            setOpen(true);
          }}
          aria-label={c.expandDiagramAria(number)}
          className="-my-1 inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-surface px-3.5 text-[13px] font-bold text-ink-2 shadow-soft ring-1 ring-line transition-colors duration-(--duration-fast) hover:text-brand-ink hover:ring-brand/40 active:scale-[0.97] max-sm:w-full max-sm:justify-center sm:h-8 sm:px-3 print:hidden"
        >
          <Maximize2 className="size-4" aria-hidden="true" />
          {c.expandDiagram}
        </button>
      </figcaption>
      {viewed ? (
        <FigureViewer
          open={open}
          onClose={() => setOpen(false)}
          label={c.figureNo(number)}
          title={caption}
          ratio={size.w / size.h}
        >
          <div className="size-full rounded-lg bg-surface shadow-card ring-1 ring-line">
            <Diagram name={name} layout="wide" />
          </div>
        </FigureViewer>
      ) : null}
    </figure>
  );
}

/**
 * One command: scrolls sideways on its own line (never broken mid-flag) with a copy button;
 * wraps on paper, where nothing scrolls.
 */
function CommandLine({ cmd, note }: { cmd: string; note: string }) {
  const c = devGuideCopy;
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 1600);
    return () => window.clearTimeout(timer);
  }, [copied]);
  const copy = () => {
    // Insecure contexts (plain http on a school network) have no clipboard API.
    if (!('clipboard' in navigator)) return;
    void navigator.clipboard
      .writeText(cmd)
      .then(() => setCopied(true))
      .catch(() => undefined);
  };
  return (
    <li className="min-w-0">
      <div className="flex items-stretch overflow-hidden rounded-md bg-surface ring-1 ring-line">
        <code className="block min-w-0 flex-1 [scrollbar-width:thin] overflow-x-auto overscroll-x-contain px-3 py-2.5 font-mono text-[13px] leading-snug whitespace-pre text-ink sm:py-2 print:py-2 print:wrap-anywhere print:whitespace-pre-wrap">
          <span className="mr-2 text-brand select-none" aria-hidden="true">
            $
          </span>
          {cmd}
        </code>
        <button
          type="button"
          onClick={copy}
          aria-label={c.copyCommand(cmd)}
          title={c.copyCommand(cmd)}
          className={cn(
            'grid w-11 shrink-0 place-items-center border-l border-line transition-colors duration-(--duration-fast) hover:bg-surface-2 sm:w-10 print:hidden',
            copied ? 'text-ok-ink' : 'text-muted hover:text-ink',
          )}
        >
          {copied ? (
            <Check className="size-4" aria-hidden="true" />
          ) : (
            <Copy className="size-4" aria-hidden="true" />
          )}
        </button>
      </div>
      <span className="mt-1 block px-1 text-xs text-muted">{note}</span>
      <span className="sr-only" aria-live="polite">
        {copied ? c.copied : ''}
      </span>
    </li>
  );
}
