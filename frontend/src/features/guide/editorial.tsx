import { ArrowUp, ChevronDown, Download, Info, Lightbulb } from 'lucide-react';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { LanguageSwitch } from '@/components/LanguageSwitch';
import { Logo, LogoMark, Wordmark } from '@/components/Logo';
import { ThemeSwitch } from '@/components/ThemeSwitch';
import { cn } from '@/lib/cn';
import { commonCopy } from '@/lib/commonCopy';

/**
 * The editorial frame shared by the user guide (`/guide`) and the developer guide
 * (`/guide/dev`): sticky header, contents (sidebar on desktop, jump bar on phones),
 * chapter headings, the text blocks both pages use, and the A4 print rules.
 */

/** What the contents need from a chapter. */
export interface TocEntry {
  id: string;
  kicker: string;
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
        'inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full bg-brand font-bold text-white shadow-soft transition-colors duration-(--duration-fast) hover:bg-brand-strong dark:text-canvas',
        compact ? 'h-8 px-3 text-[13px] sm:h-9 sm:px-4 sm:text-sm' : 'h-10 w-full px-4 text-sm',
      )}
    >
      <Download className="size-4" aria-hidden="true" />
      {compact ? (
        <>
          <span className="sm:hidden">{short}</span>
          <span className="max-sm:hidden">{label}</span>
        </>
      ) : (
        label
      )}
    </a>
  );
}

/**
 * An understated pill to the other guide (user ↔ developer). Phones show the icon only
 * (the name stays in the accessible label and tooltip) so the header never wraps.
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
      className="glass inline-flex size-8 shrink-0 items-center justify-center gap-1.5 rounded-full text-[13px] font-bold text-ink-2 ring-1 ring-line transition-colors duration-(--duration-fast) hover:text-brand-ink hover:ring-brand/40 sm:h-9 sm:w-auto sm:px-3.5"
    >
      {icon}
      <span className="max-sm:hidden" aria-hidden="true">
        {label}
      </span>
    </Link>
  );
}

/**
 * The sticky header: the logo goes home (as in every other header), then the guide's name,
 * then the page's own actions, theme and language.
 */
export function EditorialHeader({ suffix, actions }: { suffix: string; actions: ReactNode }) {
  return (
    <header className="glass-bar safe-px sticky top-0 z-30 border-b border-line print:hidden">
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-1.5 sm:h-16 sm:gap-3">
        <Link
          to="/"
          aria-label={commonCopy.logoHome}
          className="-m-1 shrink-0 rounded-md p-1 transition-transform active:scale-95"
        >
          {/* The narrowest phones keep the mark only, so the actions never push the page
              sideways; the link keeps its name either way. */}
          <span className="inline-flex items-center gap-2">
            <LogoMark />
            <Wordmark className="text-lg max-[399px]:hidden" />
          </span>
        </Link>
        <span className="hidden h-5 w-px bg-line-strong sm:block" aria-hidden="true" />
        <span className="hidden min-w-0 truncate text-sm font-bold text-muted sm:block">
          {suffix}
        </span>
        <span className="ml-auto flex items-center gap-1.5 sm:gap-2">
          {actions}
          <ThemeSwitch className="size-8 sm:size-9" />
          <LanguageSwitch className="h-8 sm:h-9" />
        </span>
      </div>
    </header>
  );
}

export function TocList({
  chapters,
  active,
  onPick,
}: {
  chapters: readonly TocEntry[];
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

/** Phones and tablets: the contents fold into a bar under the header. */
export function JumpBar({
  chapters,
  active,
  labels,
}: {
  chapters: readonly TocEntry[];
  active: string;
  labels: TocLabels;
}) {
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
          {labels.toc}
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
        aria-label={labels.aria}
        hidden={!open}
        className="glass-strong absolute inset-x-3 top-full mt-1.5 max-h-[70dvh] overflow-y-auto rounded-lg p-2 sm:inset-x-6"
      >
        <TocList chapters={chapters} active={active} onPick={() => setOpen(false)} />
      </nav>
    </div>
  );
}

/** The page's closing row: who wrote it, and back to the top. */
export function EditorialFooter({ suffix, backToTop }: { suffix: string; backToTop: string }) {
  return (
    <footer className="flex flex-wrap items-center justify-between gap-3 px-1 py-8 text-sm text-muted print:hidden">
      <span className="flex items-center gap-2">
        <Logo size="sm" />
        <span>{suffix}</span>
      </span>
      <a
        href="#top"
        className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 font-bold text-ink-2 hover:text-ink"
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
export function PrintToc({
  title,
  chapters,
}: {
  title: string;
  chapters: readonly (TocEntry & { title: string })[];
}) {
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

/** One chapter: numbered kicker, heading, lead, then its blocks. Each prints on a new page. */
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
          <span className="tracking-wide">{chapterNo}</span>
          <span className="h-px w-6 bg-line-strong" aria-hidden="true" />
          <span>{kicker}</span>
        </p>
        <h2
          id={headingId}
          className="mt-3 text-2xl leading-snug font-extrabold tracking-tight text-ink sm:text-[1.875rem] print:text-[1.6rem]"
        >
          {title}
        </h2>
        {lead ? (
          <p className="mt-3 max-w-3xl text-[15px] leading-relaxed text-ink-2 sm:text-base print:text-sm">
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
  return <p className="max-w-3xl leading-relaxed text-ink-2">{text}</p>;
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
