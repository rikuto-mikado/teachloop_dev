import {
  ArrowRight,
  ArrowUpRight,
  BookOpenText,
  ChevronRight,
  DatabaseZap,
  EyeOff,
  MonitorSmartphone,
  School,
  ShieldCheck,
  UserRoundX,
  Wrench,
  type LucideIcon,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { Glyph } from '@/components/icons/Glyph';
import { GUIDE_PATH } from '@/features/guide/guideConfig';
import { LogoMark, Wordmark } from '@/components/Logo';
import { Button } from '@/components/ui/Button';
import { InfoTip } from '@/components/ui/InfoTip';
import { Modal } from '@/components/ui/Modal';
import { cn } from '@/lib/cn';
import { commonCopy } from '@/lib/commonCopy';
import { landingCopy } from './copy';

const GITHUB_USER = 'rikuto-mikado';
const GITHUB_URL = `https://github.com/${GITHUB_USER}`;

/** GitHub's mark (lucide no longer ships brand icons). */
function GitHubMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" className={className} aria-hidden="true">
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
    </svg>
  );
}

/** The guide's four sections, in reading order, each with its icon badge. */
const GUIDE_SECTIONS: {
  key: 'data' | 'device' | 'classroom' | 'maintenance';
  icon: LucideIcon;
  badge: string;
}[] = [
  { key: 'data', icon: ShieldCheck, badge: 'bg-ok-soft text-ok-ink' },
  { key: 'device', icon: MonitorSmartphone, badge: 'bg-unsure-soft text-unsure-ink' },
  { key: 'classroom', icon: School, badge: 'bg-brand-soft text-brand-ink' },
  { key: 'maintenance', icon: Wrench, badge: 'bg-help-soft text-help-ink' },
];

/** The three guarantees a teacher or school IT reviewer looks for first, in reading order. */
const GUIDE_CHIPS: { key: 'account' | 'storage' | 'tracking'; icon: LucideIcon }[] = [
  { key: 'account', icon: UserRoundX },
  { key: 'storage', icon: DatabaseZap },
  { key: 'tracking', icon: EyeOff },
];

/**
 * "Privacy & usage": the three guarantees at a glance, then what happens to data and what a
 * school needs in four short cards (a 2×2 bento from `sm`, full-width cards on phones).
 */
function GuideDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const g = landingCopy.guide;
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={g.title}
      description={g.lead}
      size="lg"
      footer={
        <Button variant="secondary" onClick={onClose}>
          {commonCopy.close}
        </Button>
      }
    >
      <ul className="mb-4 grid gap-1.5 sm:flex sm:flex-wrap sm:gap-2">
        {GUIDE_CHIPS.map(({ key, icon: Icon }) => (
          <li
            key={key}
            className="inline-flex items-center gap-2 rounded-full bg-brand-soft py-1.5 pr-3.5 pl-2 text-[13px] leading-snug font-bold text-brand-ink ring-1 ring-brand/15 ring-inset"
          >
            <span
              className="grid size-6 shrink-0 place-items-center rounded-full bg-surface text-brand shadow-soft"
              aria-hidden="true"
            >
              <Icon className="size-3.5" />
            </span>
            {g.chips[key]}
          </li>
        ))}
      </ul>
      <div className="grid gap-3 sm:grid-cols-2">
        {GUIDE_SECTIONS.map(({ key, icon: Icon, badge }) => {
          const section = g.sections[key];
          return (
            <section
              key={key}
              className="rounded-lg bg-surface p-4 ring-1 ring-line ring-inset sm:p-5"
            >
              <div className="flex items-center gap-2.5">
                <span
                  className={cn('grid size-8 shrink-0 place-items-center rounded-md', badge)}
                  aria-hidden="true"
                >
                  <Icon className="size-4" />
                </span>
                <h3 className="min-w-0 text-[15px] leading-snug font-extrabold text-balance text-ink">
                  {section.title}
                </h3>
              </div>
              <ul className="mt-3 flex flex-col gap-1.5">
                {section.points.map((point) => (
                  <li
                    key={point}
                    className="relative pl-3.5 text-sm leading-relaxed text-pretty text-ink-2 before:absolute before:top-[0.6em] before:left-0.5 before:size-1.5 before:rounded-full before:bg-line-strong"
                  >
                    {point}
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </Modal>
  );
}

/** Shared frame for the footer's two stacked cards: same size, radius and lift. */
const FOOTER_CARD =
  'group flex w-full items-center gap-3 rounded-lg bg-surface py-2.5 pr-3.5 pl-2.5 shadow-soft ring-1 ring-line transition-[box-shadow,transform] duration-(--duration-base) ease-(--ease-out-soft) hover:-translate-y-0.5 hover:shadow-card active:translate-y-0';

/**
 * Landing-page-only footer: product line, data note (with the privacy & usage dialog), the
 * user guide and the author's GitHub as two stacked cards, and a quiet bottom bar with the
 * build's version and maintenance window.
 */
export function LandingFooter() {
  const f = landingCopy.footer;
  const year = new Date().getFullYear();
  const [guideOpen, setGuideOpen] = useState(false);
  return (
    <footer className="glass-bar mt-auto border-t border-line/80">
      <div className="safe-px mx-auto flex w-full max-w-6xl flex-col gap-6 pt-8 pb-6 sm:flex-row sm:items-start sm:justify-between 2xl:max-w-7xl">
        <div className="max-w-md min-w-0">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <span className="flex items-center gap-2">
              <LogoMark className="size-6" />
              <Wordmark />
            </span>
            {/* The product's nickname, in the hero's own style (tap mark + highlighter). */}
            <span className="inline-flex items-center gap-1.5 text-sm font-extrabold tracking-wide text-ink">
              <span
                className="grid size-5 shrink-0 place-items-center rounded-md bg-brand text-white dark:text-canvas"
                aria-hidden="true"
              >
                <Glyph name="tap" className="size-3.5" />
              </span>
              <span>
                <span className="text-brand">{landingCopy.tagAccent}</span>
                <span className="bg-[linear-gradient(transparent_60%,var(--color-brand-soft)_60%)] px-0.5">
                  {landingCopy.tagMain}
                </span>
              </span>
            </span>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-muted">{f.product}</p>
          <p className="mt-3 flex items-start gap-1.5 text-xs leading-relaxed text-faint">
            <ShieldCheck className="mt-px size-3.5 shrink-0" aria-hidden="true" />
            <span>
              {f.privacy}
              {commonCopy.sentenceGap}
              <button
                type="button"
                onClick={() => setGuideOpen(true)}
                aria-haspopup="dialog"
                className="group -my-1 inline-flex items-center gap-0.5 rounded-xs py-1 font-bold whitespace-nowrap text-muted underline decoration-line-strong decoration-1 underline-offset-[3px] transition-colors duration-(--duration-base) hover:text-brand hover:decoration-brand/50"
              >
                {f.guide}
                <ChevronRight
                  className="size-3 transition-transform duration-(--duration-base) ease-(--ease-out-soft) group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </button>
            </span>
          </p>
        </div>

        {/* Two equal cards, always stacked: in-app guide (→) above the external GitHub (↗). */}
        <div className="flex w-full flex-col gap-2.5 sm:w-64 sm:shrink-0">
          <Link
            to={GUIDE_PATH}
            className={cn(FOOTER_CARD, 'hover:ring-brand/40 dark:hover:ring-brand/50')}
          >
            <span
              className="grid size-9 shrink-0 place-items-center rounded-md bg-linear-to-br from-brand to-ok text-white shadow-soft"
              aria-hidden="true"
            >
              <BookOpenText className="size-5" />
            </span>
            <span className="flex min-w-0 flex-1 flex-col-reverse leading-tight">
              {/* Title first in the DOM so the link's name leads with it. */}
              <span className="truncate text-sm font-extrabold text-ink">{f.guideCard.title}</span>
              <span className="truncate text-[11px] font-bold tracking-wide text-faint">
                {f.guideCard.eyebrow}
              </span>
            </span>
            <ArrowRight
              className="size-4 shrink-0 text-faint transition-[color,transform] duration-(--duration-base) group-hover:translate-x-0.5 group-hover:text-brand"
              aria-hidden="true"
            />
          </Link>
          <a
            href={GITHUB_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={f.github(GITHUB_USER)}
            className={cn(FOOTER_CARD, 'hover:ring-line-strong')}
          >
            <span className="grid size-9 shrink-0 place-items-center rounded-md bg-ink text-canvas">
              <GitHubMark className="size-5" />
            </span>
            <span className="flex min-w-0 flex-1 flex-col leading-tight">
              <span className="text-[11px] font-bold tracking-wide text-faint">Made by</span>
              <span className="truncate text-sm font-extrabold text-ink">@{GITHUB_USER}</span>
            </span>
            <ArrowUpRight
              className="size-4 shrink-0 text-faint transition-[color,transform] duration-(--duration-base) group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-ink"
              aria-hidden="true"
            />
          </a>
        </div>
      </div>
      <div className="safe-px safe-pb mx-auto flex w-full max-w-6xl flex-col gap-x-6 gap-y-1 border-t border-line/60 pt-3 text-xs text-faint sm:flex-row sm:items-center sm:justify-between 2xl:max-w-7xl">
        <small className="tnum py-1 text-xs">
          © {year} TeachLoop
          <span className="mx-1.5 text-line-strong" aria-hidden="true">
            ·
          </span>
          <span className="sr-only">{f.version(__BUILD_DATE__)}</span>
          <span aria-hidden="true" title={f.version(__BUILD_DATE__)}>
            v{__BUILD_DATE__}
          </span>
        </small>
        <p className="-ml-0.5 flex items-center gap-1.5 sm:ml-0">
          <Wrench className="size-3.5 shrink-0" aria-hidden="true" />
          <span>
            {f.maintenance}
            {commonCopy.colon}
            <span className="tnum whitespace-nowrap">{f.maintenanceWhen}</span>
          </span>
          <span className="-my-1.5 -mr-1.5">
            <InfoTip label={f.maintenanceInfo}>{f.maintenanceNote}</InfoTip>
          </span>
        </p>
      </div>
      <GuideDialog open={guideOpen} onClose={() => setGuideOpen(false)} />
    </footer>
  );
}
