import { ArrowUpRight, ShieldCheck } from 'lucide-react';
import { Glyph } from '@/components/icons/Glyph';
import { LogoMark, Wordmark } from '@/components/Logo';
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

/** Landing-page-only footer: product line, data note, and the author's GitHub. */
export function LandingFooter() {
  const year = new Date().getFullYear();
  return (
    <footer className="glass-bar mt-auto border-t border-line/80">
      <div className="safe-px mx-auto flex w-full max-w-5xl flex-col gap-6 pt-8 pb-6 sm:flex-row sm:items-start sm:justify-between">
        <div className="max-w-md">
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
          <p className="mt-2 text-sm leading-relaxed text-muted">{landingCopy.footer.product}</p>
          <p className="mt-3 flex items-start gap-1.5 text-xs leading-relaxed text-faint">
            <ShieldCheck className="mt-px size-3.5 shrink-0" aria-hidden="true" />
            {landingCopy.footer.privacy}
          </p>
        </div>

        <a
          href={GITHUB_URL}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={landingCopy.footer.github(GITHUB_USER)}
          className="group inline-flex items-center gap-3 self-start rounded-lg bg-surface py-2.5 pr-3.5 pl-2.5 shadow-soft ring-1 ring-line transition-[box-shadow,transform] duration-(--duration-base) ease-(--ease-out-soft) hover:-translate-y-0.5 hover:shadow-card hover:ring-line-strong active:translate-y-0"
        >
          <span className="grid size-9 place-items-center rounded-md bg-ink text-canvas">
            <GitHubMark className="size-5" />
          </span>
          <span className="flex flex-col leading-tight">
            <span className="text-[11px] font-bold tracking-wide text-faint">Made by</span>
            <span className="text-sm font-extrabold text-ink">@{GITHUB_USER}</span>
          </span>
          <ArrowUpRight
            className="size-4 text-faint transition-transform duration-(--duration-base) group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-ink"
            aria-hidden="true"
          />
        </a>
      </div>
      <div className="safe-px safe-pb mx-auto w-full max-w-5xl border-t border-line/60 pt-4 text-xs text-faint">
        <small className="tnum">© {year} TeachLoop</small>
      </div>
    </footer>
  );
}
