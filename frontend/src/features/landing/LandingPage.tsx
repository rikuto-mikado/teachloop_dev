import { ArrowRight, DoorOpen, Play, Presentation } from 'lucide-react';
import { Glyph, MoodFace } from '@/components/icons/Glyph';
import { useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { Logo } from '@/components/Logo';
import { CurveBackdrop } from './CurveBackdrop';
import { LandingFooter } from './LandingFooter';
import { useFeedback } from '@/components/ui/feedback-context';
import { Spinner } from '@/components/ui/Spinner';
import { api, ApiError } from '@/lib/api';
import { cn } from '@/lib/cn';
import { storage } from '@/lib/storage';

export function LandingPage() {
  const navigate = useNavigate();
  const { toast } = useFeedback();
  const [creating, setCreating] = useState<'room' | 'demo' | null>(null);

  const createRoom = async (demo: boolean) => {
    if (creating) return;
    setCreating(demo ? 'demo' : 'room');
    try {
      const { roomCode, hostToken } = await api.createRoom();
      storage.setHostToken(roomCode, hostToken);
      if (demo) storage.setDemo(roomCode, 'new');
      void navigate(`/host/${roomCode}`);
    } catch (error) {
      toast(
        error instanceof ApiError
          ? error.message
          : '部屋を作成できませんでした。もう一度お試しください。',
        'error',
      );
      setCreating(null);
    }
  };

  return (
    <div className="relative flex flex-col overflow-x-clip">
      <BackgroundGlow />
      {/* The first screen is exactly one viewport tall: everything above the footer's top
          border is visible without scrolling, and the footer starts right at the fold. */}
      <section className="flex min-h-svh flex-col">
        <header className="safe-px mx-auto flex w-full max-w-6xl items-center pt-4 sm:pt-6 2xl:max-w-7xl">
          <Logo />
        </header>

        <main className="safe-px mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center gap-[clamp(1rem,4.8svh,4rem)] py-[clamp(1rem,4svh,3.5rem)] lg:gap-[clamp(1.5rem,6svh,4.5rem)] 2xl:max-w-7xl">
          <div className="grid items-center gap-[clamp(1rem,3.4svh,2.25rem)] lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-12">
            <div className="animate-fade-up">
              <p className="mb-2.5 flex items-center gap-2 sm:mb-3">
                <span
                  className="grid size-7 shrink-0 place-items-center rounded-lg bg-brand text-white shadow-soft sm:size-8 lg:size-[clamp(2rem,4.6svh,2.625rem)] dark:text-canvas"
                  aria-hidden="true"
                >
                  <Glyph name="tap" className="size-4.5 sm:size-5 lg:size-[60%]" />
                </span>
                <span className="text-[15px] font-extrabold tracking-wide text-ink sm:text-lg lg:text-[clamp(1.125rem,2.7svh,1.5rem)]">
                  <span className="text-brand">ポチッと</span>
                  <span className="bg-[linear-gradient(transparent_60%,var(--color-brand-soft)_60%)] px-0.5">
                    ミニ先生
                  </span>
                </span>
              </p>
              <p className="mb-3 inline-flex items-center gap-2 rounded-full bg-surface px-3 py-1 text-xs font-bold text-muted shadow-soft ring-1 ring-line sm:mb-4 [@media(max-height:700px)]:hidden [@media(max-height:800px)]:max-sm:hidden">
                <span className="size-1.5 rounded-full bg-ok" aria-hidden="true" />
                アカウント登録なし・すぐに使えます
              </p>
              <h1 className="text-[clamp(1.5rem,6.4vw,2rem)] leading-[1.3] font-extrabold tracking-tight sm:text-5xl sm:leading-[1.15] lg:text-[clamp(2.25rem,min(3.4vw,5.6svh),3rem)]">
                「わかった」も「教えて」も、
                <br />
                その場で見える。
              </h1>
              <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-pretty text-muted sm:mt-4 sm:text-lg lg:mt-[clamp(1rem,2.6svh,1.75rem)] lg:max-w-2xl lg:text-[clamp(1rem,2.3svh,1.3rem)]">
                生徒はワンタップで理解度を送るだけ。先生の画面にクラスの様子が集まり、教え合いのペアを一瞬でつくれます。
              </p>
              <DemoLink
                className="mt-[clamp(1rem,3svh,2rem)] hidden lg:inline-flex"
                busy={creating === 'demo'}
                disabled={creating !== null}
                onClick={() => void createRoom(true)}
              />
            </div>

            <div className="flex flex-col gap-[clamp(0.625rem,1.8svh,1rem)] sm:grid sm:grid-cols-2 sm:gap-4 lg:flex lg:flex-col lg:gap-[clamp(0.75rem,2.2svh,1.25rem)]">
              <ActionCard
                onClick={() => void createRoom(false)}
                busy={creating === 'room'}
                tone="brand"
                icon={<Presentation className="size-6 sm:size-7" aria-hidden="true" />}
                eyebrow="先生・進行役の方"
                title="部屋を作成する"
                body="部屋番号とQRコードを発行します。"
              />
              <ActionCard
                onClick={() => void navigate('/join')}
                tone="ok"
                icon={<DoorOpen className="size-6 sm:size-7" aria-hidden="true" />}
                eyebrow="生徒の方"
                title="部屋に参加する"
                body="部屋番号の入力か、QRコードの読み取りで参加します。"
              />
              <DemoLink
                className="self-center sm:col-span-2 lg:hidden"
                busy={creating === 'demo'}
                disabled={creating !== null}
                onClick={() => void createRoom(true)}
              />
            </div>
          </div>

          <ol
            className="grid grid-cols-3 gap-2 text-sm sm:gap-3 lg:gap-4 [@media(max-height:560px)]:hidden"
            aria-label="使い方"
          >
            <HowStep
              n={1}
              art={
                <span className="flex -space-x-1.5">
                  <MoodFace mood="ok" className="size-5 sm:size-6" />
                  <MoodFace mood="unsure" className="size-5 sm:size-6" />
                  <MoodFace mood="help" className="size-5 sm:size-6" />
                </span>
              }
              title="理解度をえらぶ"
              shortTitle="えらぶ"
              body="問題を解いたら、今の自分に近いものをタップ。"
            />
            <HowStep
              n={2}
              art={<Glyph name="pair" className="size-5 text-ok sm:size-6" />}
              title="ペアが自動で決まる"
              shortTitle="ペアが決まる"
              body="「わかった」と「教えてほしい」を先生がワンボタンでマッチング。"
            />
            <HowStep
              n={3}
              art={<Glyph name="highFive" className="size-5 text-help sm:size-6" />}
              title="教え合う"
              body="終わったら完了ボタン。先生の画面にすぐ反映されます。"
            />
          </ol>
        </main>
      </section>

      <LandingFooter />
    </div>
  );
}

function DemoLink({
  onClick,
  busy,
  disabled,
  className,
}: {
  onClick: () => void;
  busy: boolean;
  disabled: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        'group inline-flex min-h-11 items-center gap-2.5 rounded-full py-1.5 pr-4 pl-1.5 text-left text-sm font-bold text-muted transition-colors hover:bg-surface/70 hover:text-ink disabled:opacity-60',
        className,
      )}
    >
      <span className="grid size-7 shrink-0 place-items-center rounded-full bg-surface text-brand shadow-soft ring-1 ring-line transition-transform group-hover:scale-105">
        {busy ? (
          <Spinner className="text-xs" />
        ) : (
          <Play className="size-3.5 translate-x-px fill-current" aria-hidden="true" />
        )}
      </span>
      <span>
        デモで試してみる
        <span className="mt-0.5 hidden text-xs font-medium text-faint sm:block">
          架空の生徒が自動で動くので、1人で流れを体験できます
        </span>
      </span>
    </button>
  );
}

function ActionCard({
  onClick,
  busy,
  tone,
  icon,
  eyebrow,
  title,
  body,
}: {
  onClick: () => void;
  busy?: boolean;
  tone: 'brand' | 'ok';
  icon: ReactNode;
  eyebrow: string;
  title: string;
  body: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy}
      aria-busy={busy || undefined}
      className={cn(
        // Phone: one compact row (icon · text); larger screens: a roomy card.
        'group relative flex min-h-[clamp(4.75rem,12.5svh,8.25rem)] items-center gap-4 rounded-xl p-4 text-left shadow-card ring-1 transition-[transform,box-shadow] duration-(--duration-base) ease-(--ease-out-soft) sm:items-start sm:p-6 lg:min-h-[clamp(8rem,23svh,15rem)] lg:items-center lg:gap-5 lg:px-[clamp(1.5rem,3svh,2.25rem)]',
        'hover:-translate-y-0.5 hover:shadow-pop active:translate-y-0 active:scale-[0.99] disabled:cursor-wait',
        tone === 'brand'
          ? 'bg-brand text-white ring-brand-strong/40 dark:text-canvas'
          : 'bg-surface text-ink ring-line',
      )}
    >
      <span
        className={cn(
          'grid size-12 shrink-0 place-items-center rounded-lg sm:size-14 lg:size-[clamp(3.5rem,8svh,4.75rem)]',
          tone === 'brand' ? 'bg-white/15' : 'bg-ok-soft text-ok-ink',
        )}
      >
        {busy ? <Spinner className="text-2xl" label="作成中" /> : icon}
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className={cn('text-xs font-bold', tone === 'brand' ? 'opacity-80' : 'text-muted')}>
          {eyebrow}
        </span>
        <span className="mt-0.5 flex items-center gap-2 text-xl font-extrabold tracking-tight sm:text-2xl lg:text-[clamp(1.5rem,3.5svh,2.125rem)]">
          {title}
          <ArrowRight
            className="size-5 shrink-0 transition-transform duration-(--duration-base) group-hover:translate-x-1 sm:size-6"
            aria-hidden="true"
          />
        </span>
        <span
          className={cn(
            'mt-1 text-[13px] leading-relaxed sm:text-sm lg:text-[clamp(0.875rem,1.9svh,1rem)] [@media(max-height:700px)]:max-sm:hidden',
            tone === 'brand' ? 'opacity-85' : 'text-muted',
          )}
        >
          {body}
        </span>
      </span>
    </button>
  );
}

function HowStep({
  n,
  art,
  title,
  shortTitle,
  body,
}: {
  n: number;
  art: ReactNode;
  title: string;
  /** For the narrow three-up tiles on phones. */
  shortTitle?: string;
  body: string;
}) {
  return (
    <li className="flex min-h-[clamp(4.25rem,11.5svh,7.5rem)] flex-col justify-center rounded-lg bg-surface/70 p-2.5 ring-1 ring-line backdrop-blur-sm sm:justify-start sm:p-4 lg:min-h-[clamp(6rem,18svh,11rem)] lg:justify-center lg:p-[clamp(1rem,2.6svh,1.5rem)]">
      {/* Phone: number + picture + title stacked in three narrow tiles (body on larger screens). */}
      <div className="flex flex-col items-start gap-1.5 font-extrabold text-ink sm:flex-row sm:items-center sm:gap-2">
        <span className="flex w-full items-center justify-between gap-2 sm:contents">
          <span className="tnum grid size-6 shrink-0 place-items-center rounded-full bg-brand-soft text-xs text-brand-ink">
            {n}
          </span>
          <span className="sm:order-last sm:ml-auto" aria-hidden="true">
            {art}
          </span>
        </span>
        <span className="text-[13px] leading-snug sm:hidden">{shortTitle ?? title}</span>
        <span className="hidden text-sm leading-snug sm:inline lg:text-[clamp(0.875rem,2svh,1.0625rem)]">
          {title}
        </span>
      </div>
      <p className="mt-1.5 hidden leading-relaxed text-muted sm:block lg:mt-[clamp(0.375rem,1.2svh,0.75rem)] lg:text-[clamp(0.875rem,1.9svh,1rem)]">
        {body}
      </p>
    </li>
  );
}

function BackgroundGlow() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <CurveBackdrop />
      <div className="absolute top-1/2 -left-40 size-[30rem] rounded-full bg-ok/8 blur-3xl" />
      <div className="absolute right-1/4 -bottom-40 size-[26rem] rounded-full bg-help/8 blur-3xl" />
    </div>
  );
}
