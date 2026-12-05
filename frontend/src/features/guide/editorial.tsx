import { ArrowUp, Download, Info, Lightbulb, ListTree } from 'lucide-react';
import { useReducedMotion } from 'motion/react';
import {
  useEffect,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
  type RefObject,
} from 'react';
import { Link } from 'react-router';
import { LanguageSwitch } from '@/components/LanguageSwitch';
import { Logo, LogoMark, Wordmark } from '@/components/Logo';
import { ThemeSwitch } from '@/components/ThemeSwitch';
import { Modal } from '@/components/ui/Modal';
import { cn } from '@/lib/cn';
import { commonCopy } from '@/lib/commonCopy';
import { useMediaQuery, WIDE_QUERY } from '@/lib/useMediaQuery';
import { useAutoHide } from './hooks';

/**
 * The editorial frame shared by the user guide (`/guide`) and the developer guide
 * (`/guide/dev`): sticky header, contents (sidebar on desktop, a bar and a sheet on phones
 * and tablets), chapter headings, the text blocks both pages use, and the A4 print rules.
 *
 * Phones (< sm) read edge to edge: no page margin and no card around the article, so a line
 * gets the whole width (only the chapters' own padding remains).
 */

/** What the contents need from a chapter. */
export interface TocEntry {
  id: string;
  kicker: string;
  title: string;
}

export interface TocLabels {
  /** Visible heading ("目次"). */
  toc: string;
  /** Accessible name of the contents navigation. */
  aria: string;
}

/**
 * A4 pages with a running footer, and print-only fixes. Only while a guide is mounted, so the
 * class summary's own printing elsewhere in the app is untouched.
 */
export function PageStyle({ footer }: { footer: string }) {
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

/**
 * Header controls on phones: a 40 px face with a 44 px hit area (the extra 2 px each side
 * reaches into the gap, never into a neighbour).
 */
const HIT = "relative after:absolute after:-inset-0.5 after:content-['']";

/** The download button for a guide's pre-generated A4 PDF. */
export function PdfLink({
  href,
  file,
  label,
  short,
  compact = false,
}: {
  href: string;
  file: string;
  label: string;
  short: string;
  compact?: boolean;
}) {
  return (
    <a
      href={href}
      download={file}
      className={cn(
        'inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full bg-brand font-bold text-white shadow-soft transition-colors duration-(--duration-fast) hover:bg-brand-strong active:scale-[0.97] dark:text-canvas',
        compact
          ? cn(HIT, 'h-10 px-3.5 text-[13px] sm:h-9 sm:px-4 sm:text-sm')
          : 'h-11 w-full px-4 text-sm sm:h-10',
      )}
    >
      <Download className="size-4" aria-hidden="true" />
      {compact ? (
        <>
          {/* The full label from md: between sm and md the header is still too narrow. */}
          <span className="md:hidden">{short}</span>
          <span className="max-md:hidden">{label}</span>
        </>
      ) : (
        label
      )}
    </a>
  );
}

/**
 * An understated pill to the other guide (user ↔ developer). Below md it shows the icon
 * only (the name stays in the accessible label and tooltip) so the header never overflows.
 */
export function GuideSwitchLink({
  to,
  icon,
  label,
}: {
  to: string;
  icon: ReactNode;
  label: string;
}) {
  return (
    <Link
      to={to}
      aria-label={label}
      title={label}
      className={cn(
        HIT,
        'glass inline-flex size-10 shrink-0 items-center justify-center gap-1.5 rounded-full text-[13px] font-bold text-ink-2 ring-1 ring-line transition-colors duration-(--duration-fast) hover:text-brand-ink hover:ring-brand/40 active:scale-95 sm:size-9 md:w-auto md:px-3.5',
      )}
    >
      {icon}
      <span className="max-md:hidden" aria-hidden="true">
        {label}
      </span>
    </Link>
  );
}

/**
 * The header bar: the logo goes home (as in every other header), then the guide's name,
 * then the page's own actions, theme and language.
 */
export function EditorialHeader({ suffix, actions }: { suffix: string; actions: ReactNode }) {
  return (
    <header className="glass-bar safe-px border-b border-line">
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-2 sm:h-16 sm:gap-3">
        <Link
          to="/"
          aria-label={commonCopy.logoHome}
          className="-m-1 shrink-0 rounded-md p-1 transition-transform active:scale-95"
        >
          {/* Phones keep the mark only: the actions' 44 px targets need the width, and the
              page never moves sideways. The link keeps its name either way. */}
          <span className="inline-flex items-center gap-2">
            <LogoMark className="max-sm:size-9" />
            <Wordmark className="text-lg max-sm:hidden" />
          </span>
        </Link>
        <span className="hidden h-5 w-px bg-line-strong sm:block" aria-hidden="true" />
        <span className="hidden min-w-0 truncate text-sm font-bold text-muted sm:block">
          {suffix}
        </span>
        <span className="ml-auto flex items-center gap-2">
          {actions}
          <ThemeSwitch className={cn(HIT, 'size-10 sm:size-9')} />
          <LanguageSwitch className={cn(HIT, 'h-10 sm:h-9')} />
        </span>
      </div>
    </header>
  );
}

/**
 * Everything around a guide's article: the sticky chrome (header, and below lg the contents
 * bar, which stays while the header tucks away), the desktop sidebar, the article surface
 * and the closing row.
 */
export function EditorialShell({
  footer,
  suffix,
  actions,
  chapters,
  active,
  labels,
  sidebarFooter,
  backToTop,
  children,
}: {
  /** Running footer on paper. */
  footer: string;
  suffix: string;
  actions: ReactNode;
  chapters: readonly TocEntry[];
  active: string;
  labels: TocLabels;
  sidebarFooter: ReactNode;
  backToTop: string;
  children: ReactNode;
}) {
  const wide = useMediaQuery(WIDE_QUERY);
  const { hidden, settle, reveal } = useAutoHide(!wide);
  return (
    <div className="min-h-dvh print:min-h-0">
      <PageStyle footer={footer} />
      <div
        // A keyboard user tabbing into the tucked-away header brings it back.
        onFocus={reveal}
        className={cn(
          'sticky top-0 z-30 transition-transform duration-(--duration-slow) ease-(--ease-out-soft) print:hidden',
          hidden && '-translate-y-14 sm:-translate-y-16',
        )}
      >
        <EditorialHeader suffix={suffix} actions={actions} />
        {wide ? null : (
          <JumpBar chapters={chapters} active={active} labels={labels} onJump={settle} />
        )}
      </div>

      {/* Paper keeps a 1rem side margin inside the @page margin (the A4 PDFs are laid out
          with it). */}
      <div className="mx-auto grid max-w-7xl gap-8 sm:py-8 sm:pr-[max(1rem,env(safe-area-inset-right))] sm:pl-[max(1rem,env(safe-area-inset-left))] lg:grid-cols-[14.5rem_minmax(0,1fr)] lg:py-10 xl:gap-12 print:block print:px-4 print:py-0">
        <TocSidebar chapters={chapters} active={active} labels={labels} footer={sidebarFooter} />

        <main id="top" className="min-w-0 scroll-mt-24">
          <article className="overflow-hidden bg-surface sm:rounded-xl sm:shadow-card sm:ring-1 sm:ring-line print:overflow-visible print:rounded-none print:shadow-none print:ring-0">
            {children}
          </article>
          <EditorialFooter suffix={suffix} backToTop={backToTop} />
        </main>
      </div>
    </div>
  );
}

function TocNumber({ n, current }: { n: number; current: boolean }) {
  return (
    <span
      className={cn(
        'tnum grid size-5 shrink-0 place-items-center rounded-full text-[11px] font-extrabold',
        current ? 'bg-brand text-white dark:text-canvas' : 'bg-surface-2 text-muted',
      )}
    >
      {n}
    </span>
  );
}

export function TocList({ chapters, active }: { chapters: readonly TocEntry[]; active: string }) {
  return (
    <ol className="grid gap-0.5">
      {chapters.map((ch, i) => {
        const current = ch.id === active;
        return (
          <li key={ch.id}>
            <a
              href={`#${ch.id}`}
              aria-current={current ? 'location' : undefined}
              className={cn(
                'flex items-start gap-2.5 rounded-md px-2.5 py-2 text-sm leading-snug transition-colors duration-(--duration-fast)',
                current
                  ? 'bg-brand-soft font-extrabold text-brand-ink'
                  : 'font-semibold text-ink-2 hover:bg-surface-2 hover:text-ink',
              )}
            >
              <TocNumber n={i + 1} current={current} />
              <span className="min-w-0">{ch.kicker}</span>
            </a>
          </li>
        );
      })}
    </ol>
  );
}

/** Desktop: the sticky contents card beside the article, with the PDF button under it. */
export function TocSidebar({
  chapters,
  active,
  labels,
  footer,
}: {
  chapters: readonly TocEntry[];
  active: string;
  labels: TocLabels;
  footer: ReactNode;
}) {
  return (
    <aside className="hidden lg:block print:hidden">
      <nav
        aria-label={labels.aria}
        className="glass sticky top-24 max-h-[calc(100dvh-7rem)] overflow-y-auto rounded-xl p-3"
      >
        <p className="px-2.5 pt-1 pb-2 text-xs font-extrabold tracking-wider text-muted uppercase">
          {labels.toc}
        </p>
        <TocList chapters={chapters} active={active} />
        <div className="mt-3 border-t border-line px-1 pt-3">{footer}</div>
      </nav>
    </aside>
  );
}

/**
 * Phones and tablets: a slim bar under the header naming the chapter being read, with a
 * reading-progress line. It opens the contents as a sheet (from the bottom on phones, within
 * thumb reach), and a pick glides to the chapter with the header tucked away.
 */
export function JumpBar({
  chapters,
  active,
  labels,
  onJump,
}: {
  chapters: readonly TocEntry[];
  active: string;
  labels: TocLabels;
  onJump: () => void;
}) {
  const [open, setOpen] = useState(false);
  const reduceMotion = useReducedMotion();
  const progress = useRef<HTMLSpanElement>(null);
  const activeLink = useRef<HTMLAnchorElement>(null);
  const index = Math.max(
    0,
    chapters.findIndex((ch) => ch.id === active),
  );
  const current = chapters[index];

  // Written straight to the element: a re-render per scroll frame would be wasted work.
  useEffect(() => {
    const el = progress.current;
    if (!el) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      el.style.transform = `scaleX(${max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0})`;
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, []);

  const jump = (event: MouseEvent<HTMLAnchorElement>, id: string) => {
    const target = document.getElementById(id);
    if (!target) return;
    event.preventDefault();
    setOpen(false);
    onJump();
    // Once the sheet has let go of the page (scroll lock, focus), glide to the chapter and
    // hand it the focus so a screen reader continues from there.
    requestAnimationFrame(() => {
      target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
      window.history.replaceState(window.history.state, '', `#${id}`);
      target.focus({ preventScroll: true });
    });
  };

  return (
    <div className="glass-bar safe-px relative border-b border-line lg:hidden">
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
        className="mx-auto flex h-11 w-full max-w-7xl items-center gap-2.5 text-left text-sm"
      >
        <span className="tnum grid size-5 shrink-0 place-items-center rounded-full bg-brand text-[11px] font-extrabold text-white dark:text-canvas">
          {index + 1}
        </span>
        <span className="min-w-0 flex-1 truncate font-bold text-ink">{current?.kicker}</span>
        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-surface-2 py-1 pr-3 pl-2.5 text-xs font-extrabold text-ink-2 ring-1 ring-line">
          <ListTree className="size-3.5" aria-hidden="true" />
          {labels.toc}
        </span>
      </button>
      <span
        ref={progress}
        className="absolute inset-x-0 -bottom-px h-0.5 origin-left scale-x-0 bg-brand"
        aria-hidden="true"
      />
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={labels.toc}
        initialFocus={activeLink}
      >
        <nav aria-label={labels.aria}>
          <TocSheetList chapters={chapters} active={active} onPick={jump} activeRef={activeLink} />
        </nav>
      </Modal>
    </div>
  );
}

function TocSheetList({
  chapters,
  active,
  onPick,
  activeRef,
}: {
  chapters: readonly TocEntry[];
  active: string;
  onPick: (event: MouseEvent<HTMLAnchorElement>, id: string) => void;
  activeRef: RefObject<HTMLAnchorElement | null>;
}) {
  // A long contents list opens with the current chapter in view.
  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: 'nearest' });
  }, [activeRef]);
  return (
    <ol className="-mx-2 grid gap-1">
      {chapters.map((ch, i) => {
        const current = ch.id === active;
        return (
          <li key={ch.id}>
            <a
              ref={current ? activeRef : undefined}
              href={`#${ch.id}`}
              onClick={(e) => onPick(e, ch.id)}
              aria-current={current ? 'location' : undefined}
              className={cn(
                'flex min-h-14 items-start gap-3 rounded-lg px-3 py-2.5 transition-colors duration-(--duration-fast)',
                current ? 'bg-brand-soft' : 'hover:bg-surface-2 active:bg-surface-2',
              )}
            >
              <span className="mt-0.5">
                <TocNumber n={i + 1} current={current} />
              </span>
              <span className="min-w-0">
                <span
                  className={cn(
                    'block text-[15px] leading-snug font-extrabold',
                    current ? 'text-brand-ink' : 'text-ink',
                  )}
                >
                  {ch.kicker}
                </span>
                <span className="mt-0.5 block text-[13px] leading-snug text-muted">{ch.title}</span>
              </span>
            </a>
          </li>
        );
      })}
    </ol>
  );
}

/** The page's closing row: who wrote it, and back to the top. */
export function EditorialFooter({ suffix, backToTop }: { suffix: string; backToTop: string }) {
  return (
    <footer className="flex flex-wrap items-center justify-between gap-3 px-5 py-8 pb-[max(2rem,env(safe-area-inset-bottom))] text-sm text-muted sm:px-1 print:hidden">
      <span className="flex items-center gap-2">
        <Logo size="sm" />
        <span>{suffix}</span>
      </span>
      <a
        href="#top"
        className="-mr-2 inline-flex min-h-11 items-center gap-1.5 rounded-md px-2 font-bold text-ink-2 hover:text-ink"
      >
        <ArrowUp className="size-4" aria-hidden="true" />
        {backToTop}
      </a>
    </footer>
  );
}

/** The soft brand wash behind a hero (screen only). */
export function HeroWash() {
  return (
    <div
      className="pointer-events-none absolute inset-0 bg-[radial-gradient(48rem_26rem_at_0%_0%,var(--color-brand-soft),transparent_70%),radial-gradient(40rem_24rem_at_100%_10%,var(--color-ok-soft),transparent_70%)] opacity-90 print:hidden"
      aria-hidden="true"
    />
  );
}

/** The PDF's cover lists the chapters (on screen, the sidebar does). */
export function PrintToc({ title, chapters }: { title: string; chapters: readonly TocEntry[] }) {
  return (
    <div className="mt-10 hidden break-inside-avoid print:block">
      <p className="mb-3 text-xs font-extrabold tracking-wider text-muted uppercase">{title}</p>
      <ol className="grid grid-cols-2 gap-x-8 gap-y-2 text-[13px] leading-snug">
        {chapters.map((ch, i) => (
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
  );
}

/** The padding every block inside the article shares (hero and chapters). */
export const ARTICLE_PX = 'px-5 sm:px-10 lg:px-14 print:px-0';

/**
 * One chapter: numbered kicker, heading, lead, then its blocks. Each prints on a new page.
 * Focusable (not tabbable) so a jump from the contents moves a screen reader along too.
 */
export function ChapterSection({
  id,
  index,
  chapterNo,
  kicker,
  title,
  lead,
  children,
}: {
  id: string;
  index: number;
  chapterNo: string;
  kicker: string;
  title: string;
  lead?: string | undefined;
  children: ReactNode;
}) {
  const headingId = `${id}-title`;
  return (
    <section
      id={id}
      tabIndex={-1}
      aria-labelledby={headingId}
      className={cn(
        // Below lg only the contents bar (44 px) stays over the text once the header tucks away.
        'scroll-mt-15 border-t border-line py-10 outline-none sm:py-12 lg:scroll-mt-24 lg:py-14',
        ARTICLE_PX,
        'print:border-0 print:py-0',
        index > 0 && 'print:break-before-page',
      )}
    >
      <div className="break-after-avoid">
        <p className="flex items-center gap-2.5 text-[13px] font-extrabold text-brand-ink">
          <span className="tnum grid size-7 place-items-center rounded-lg bg-brand text-sm text-white shadow-soft dark:text-canvas print:shadow-none">
            {index + 1}
          </span>
          <span className="tracking-wide">{chapterNo}</span>
          <span className="h-px w-6 bg-line-strong" aria-hidden="true" />
          <span className="min-w-0">{kicker}</span>
        </p>
        <h2
          id={headingId}
          className="mt-3 text-[1.5rem] leading-[1.35] font-extrabold tracking-tight [word-break:auto-phrase] text-ink sm:text-[1.875rem] sm:leading-snug print:text-[1.6rem]"
        >
          {title}
        </h2>
        {lead ? (
          <p className="mt-3 max-w-3xl text-[15px] leading-[1.8] text-ink-2 sm:text-base sm:leading-relaxed print:text-sm">
            {lead}
          </p>
        ) : null}
      </div>
      <div className="mt-8 grid gap-9 sm:gap-11 print:mt-6 print:gap-7">{children}</div>
    </section>
  );
}

// ------------------------------------------------------------------------ text blocks

export function Paragraph({ text }: { text: string }) {
  return <p className="max-w-3xl leading-[1.8] text-ink-2 sm:leading-relaxed">{text}</p>;
}

/** `dense`: tighter on paper only (the developer guide fits a diagram and its notes per page). */
const DENSE_ITEM = 'print:p-3.5';
const DENSE_BODY = 'print:text-[12px] print:leading-snug';

export function StepsBlock({
  items,
  dense = false,
}: {
  items: readonly { title: string; body: string }[];
  dense?: boolean;
}) {
  return (
    <ol className={cn('grid gap-3 sm:grid-cols-2 sm:gap-4', dense && 'print:gap-3')}>
      {items.map((item, i) => (
        <li
          key={item.title}
          className={cn(
            'flex break-inside-avoid gap-3.5 rounded-lg bg-surface-2 p-4 ring-1 ring-line sm:p-5 print:bg-white',
            dense && DENSE_ITEM,
          )}
        >
          <span className="tnum grid size-8 shrink-0 place-items-center rounded-full bg-surface text-sm font-extrabold text-brand-ink shadow-soft ring-1 ring-line print:shadow-none">
            {i + 1}
          </span>
          <span className="min-w-0">
            <span className="block font-extrabold text-ink">{item.title}</span>
            <span
              className={cn('mt-1 block text-sm leading-relaxed text-ink-2', dense && DENSE_BODY)}
            >
              {item.body}
            </span>
          </span>
        </li>
      ))}
    </ol>
  );
}

export function CardsBlock({
  items,
  dense = false,
}: {
  items: readonly { icon: ReactNode; title: string; body: string }[];
  dense?: boolean;
}) {
  return (
    <ul
      className={cn(
        'grid gap-3 sm:gap-4',
        items.length % 3 === 0 ? 'sm:grid-cols-3' : 'sm:grid-cols-2',
        dense && 'print:gap-3',
      )}
    >
      {items.map((item) => (
        <li
          key={item.title}
          className={cn(
            'break-inside-avoid rounded-lg bg-surface p-4 shadow-soft ring-1 ring-line sm:p-5 print:shadow-none',
            dense && DENSE_ITEM,
          )}
        >
          <span
            className={cn(
              'grid size-10 place-items-center rounded-lg bg-brand-soft text-brand-ink',
              dense && 'print:size-8',
            )}
            aria-hidden="true"
          >
            {item.icon}
          </span>
          <span className={cn('mt-3 block font-extrabold text-ink', dense && 'print:mt-2')}>
            {item.title}
          </span>
          <span
            className={cn('mt-1 block text-sm leading-relaxed text-ink-2', dense && DENSE_BODY)}
          >
            {item.body}
          </span>
        </li>
      ))}
    </ul>
  );
}

export function TipBlock({
  tone,
  label,
  title,
  body,
  dense = false,
}: {
  tone: 'tip' | 'note';
  label: string;
  title: string;
  body: string;
  dense?: boolean;
}) {
  const Icon = tone === 'tip' ? Lightbulb : Info;
  return (
    <aside
      className={cn(
        'flex break-inside-avoid gap-3.5 rounded-lg p-4 ring-1 sm:p-5',
        dense && DENSE_ITEM,
        tone === 'tip'
          ? 'bg-ok-soft ring-ok/25 print:bg-white'
          : 'bg-unsure-soft ring-unsure/25 print:bg-white',
      )}
    >
      <Icon
        className={cn('mt-0.5 size-5 shrink-0', tone === 'tip' ? 'text-ok-ink' : 'text-unsure-ink')}
        aria-hidden="true"
      />
      <span className="min-w-0">
        <span
          className={cn(
            'block text-xs font-extrabold tracking-wider uppercase',
            tone === 'tip' ? 'text-ok-ink' : 'text-unsure-ink',
          )}
        >
          {label}
        </span>
        <span className="mt-1 block font-extrabold text-ink">{title}</span>
        <span className={cn('mt-1 block text-sm leading-relaxed text-ink-2', dense && DENSE_BODY)}>
          {body}
        </span>
      </span>
    </aside>
  );
}

export function FaqBlock({ items }: { items: readonly { q: string; a: string }[] }) {
  return (
    <dl className="grid gap-3">
      {items.map((item) => (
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
