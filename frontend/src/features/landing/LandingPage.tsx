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
    <div className="relative flex min-h-dvh flex-col overflow-hidden">
      <BackgroundGlow />
      <header className="safe-px mx-auto flex w-full max-w-5xl items-center pt-6">
        <Logo />
      </header>

      <main className="safe-px mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center py-10 sm:py-16">
        <div className="max-w-2xl animate-fade-up">
          <p className="mb-4 inline-flex items-center gap-2 rounded-full bg-surface px-3 py-1 text-xs font-bold text-muted shadow-soft ring-1 ring-line">
            <span className="size-1.5 rounded-full bg-ok" aria-hidden="true" />
            アカウント登録なし・すぐに使えます
          </p>
          <h1 className="text-[2rem] leading-[1.25] font-extrabold tracking-tight text-balance sm:text-5xl sm:leading-[1.15]">
            「わかった」も「教えて」も、
            <br className="hidden sm:block" />
            その場で見える。
          </h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-pretty text-muted sm:text-lg">
            生徒はワンタップで理解度を送るだけ。先生の画面にクラス全体の様子がリアルタイムで集まり、教え合いのペアを一瞬でつくれます。
          </p>
        </div>

        <div className="mt-10 grid gap-4 sm:mt-12 sm:grid-cols-2 sm:gap-5">
          <ActionCard
            onClick={() => void createRoom(false)}
            busy={creating === 'room'}
            tone="brand"
            icon={<Presentation className="size-7" aria-hidden="true" />}
            eyebrow="先生・進行役の方"
            title="部屋を作成する"
            body="部屋番号とQRコードを発行します。"
          />
          <ActionCard
            onClick={() => void navigate('/join')}
            tone="ok"
            icon={<DoorOpen className="size-7" aria-hidden="true" />}
            eyebrow="生徒の方"
            title="部屋に参加する"
            body="部屋番号の入力か、QRコードの読み取りで参加します。"
          />
        </div>

        <div className="mt-5 flex justify-center sm:justify-start">
          <button
            type="button"
            onClick={() => void createRoom(true)}
            disabled={creating !== null}
            className="group inline-flex items-center gap-2.5 rounded-full py-2 pr-4 pl-2 text-sm font-bold text-muted transition-colors hover:bg-surface/70 hover:text-ink disabled:opacity-60"
          >
            <span className="grid size-7 place-items-center rounded-full bg-surface text-brand shadow-soft ring-1 ring-line transition-transform group-hover:scale-105">
              {creating === 'demo' ? (
                <Spinner className="text-xs" />
              ) : (
                <Play className="size-3.5 translate-x-px fill-current" aria-hidden="true" />
              )}
            </span>
            <span>
              デモで試してみる
              <span className="ml-2 hidden font-medium text-faint sm:inline">
                架空の生徒が自動で動くので、1人で流れを体験できます
              </span>
            </span>
          </button>
        </div>

        <ol className="mt-12 grid gap-3 text-sm sm:grid-cols-3" aria-label="使い方">
          <HowStep
            n={1}
            art={
              <span className="flex -space-x-1.5">
                <MoodFace mood="ok" className="size-6" />
                <MoodFace mood="unsure" className="size-6" />
                <MoodFace mood="help" className="size-6" />
              </span>
            }
            title="理解度をえらぶ"
            body="問題を解いたら、今の自分に近いものをタップ。"
          />
          <HowStep
            n={2}
            art={<Glyph name="pair" className="size-6 text-ok" />}
            title="ペアが自動で決まる"
            body="「わかった」と「教えてほしい」を先生がワンボタンでマッチング。"
          />
          <HowStep
            n={3}
            art={<Glyph name="highFive" className="size-6 text-help" />}
            title="教え合う"
            body="終わったら完了ボタン。先生の画面にすぐ反映されます。"
          />
        </ol>
      </main>

      <LandingFooter />
    </div>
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
        'group relative flex min-h-40 flex-col items-start rounded-xl p-6 text-left shadow-card ring-1 transition-[transform,box-shadow] duration-(--duration-base) ease-(--ease-out-soft) sm:min-h-48 sm:p-7',
        'hover:-translate-y-0.5 hover:shadow-pop active:translate-y-0 active:scale-[0.99] disabled:cursor-wait',
        tone === 'brand'
          ? 'bg-brand text-white ring-brand-strong/40 dark:text-canvas'
          : 'bg-surface text-ink ring-line',
      )}
    >
      <span
        className={cn(
          'mb-5 grid size-14 place-items-center rounded-lg',
          tone === 'brand' ? 'bg-white/15' : 'bg-ok-soft text-ok-ink',
        )}
      >
        {busy ? <Spinner className="text-2xl" label="作成中" /> : icon}
      </span>
      <span className={cn('text-xs font-bold', tone === 'brand' ? 'opacity-80' : 'text-muted')}>
        {eyebrow}
      </span>
      <span className="mt-1 flex items-center gap-2 text-2xl font-extrabold tracking-tight">
        {title}
        <ArrowRight
          className="size-6 transition-transform duration-(--duration-base) group-hover:translate-x-1"
          aria-hidden="true"
        />
      </span>
      <span
        className={cn(
          'mt-2 text-sm leading-relaxed',
          tone === 'brand' ? 'opacity-85' : 'text-muted',
        )}
      >
        {body}
      </span>
    </button>
  );
}

function HowStep({
  n,
  art,
  title,
  body,
}: {
  n: number;
  art: ReactNode;
  title: string;
  body: string;
}) {
  return (
    <li className="rounded-lg bg-surface/70 p-4 ring-1 ring-line backdrop-blur-sm">
      <div className="flex items-center gap-2 font-extrabold text-ink">
        <span className="tnum grid size-6 place-items-center rounded-full bg-brand-soft text-xs text-brand-ink">
          {n}
        </span>
        {title}
        <span className="ml-auto" aria-hidden="true">
          {art}
        </span>
      </div>
      <p className="mt-1.5 leading-relaxed text-muted">{body}</p>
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
