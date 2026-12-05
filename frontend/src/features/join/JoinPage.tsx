import { ArrowLeft, QrCode } from 'lucide-react';
import { AnimatePresence, m } from 'motion/react';
import { lazy, Suspense, useCallback, useEffect, useId, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { Logo } from '@/components/Logo';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { CodeInput } from '@/components/ui/CodeInput';
import { Modal } from '@/components/ui/Modal';
import { Spinner } from '@/components/ui/Spinner';
import { NameEntry } from '@/features/student/NameEntry';
import { api, ApiError } from '@/lib/api';
import { isRoomCode } from '@/lib/roomCode';
import { storage } from '@/lib/storage';
import { commonCopy } from '@/lib/commonCopy';
import { joinCopy } from './copy';
import { ThemeSwitch } from '@/components/ThemeSwitch';
import { cn } from '@/lib/cn';
import { STUDENT_WIDE_QUERY, useMediaQuery } from '@/lib/useMediaQuery';

const QrScanner = lazy(() =>
  import('../../components/QrScanner').then((m) => ({ default: m.QrScanner })),
);

type Phase = 'code' | 'checking' | 'name';

const MESSAGES = joinCopy;

type PreflightOutcome =
  { kind: 'enter'; code: string } | { kind: 'name' } | { kind: 'error'; message: string };

/** GET /api/rooms/<code>/ and decide where this device should go next. */
async function preflight(code: string): Promise<PreflightOutcome> {
  try {
    const room = await api.lookupRoom(code, storage.studentId());
    const registered = room.isRegistered === true;
    if (!registered && room.isLocked) return { kind: 'error', message: MESSAGES.locked };
    if (!registered && room.participantCount >= room.maxParticipants) {
      return { kind: 'error', message: MESSAGES.full };
    }
    // Already joined from this device → straight back into the room.
    if (registered && storage.joinedName(code)) return { kind: 'enter', code };
    return { kind: 'name' };
  } catch (err) {
    if (err instanceof ApiError && err.code !== 'ROOM_NOT_FOUND')
      return { kind: 'error', message: err.message };
    return { kind: 'error', message: MESSAGES.notFound };
  }
}

export function JoinPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const deepLink = params.get('room');
  const [code, setCode] = useState(isRoomCode(deepLink) ? deepLink : '');
  const [phase, setPhase] = useState<Phase>(isRoomCode(deepLink) ? 'checking' : 'code');
  const [error, setError] = useState<string | null>(null);
  const [scannerOpen, setScannerOpen] = useState(false);
  const errorId = useId();
  const codeInputId = useId();
  const checkSeq = useRef(0);
  const wide = useMediaQuery(STUDENT_WIDE_QUERY);

  /** Apply a pre-flight outcome (stale outcomes from an older check are dropped). */
  const apply = useCallback(
    (seq: number, outcome: PreflightOutcome) => {
      if (seq !== checkSeq.current) return;
      if (outcome.kind === 'enter') {
        void navigate(`/room/${outcome.code}`, { replace: true });
      } else if (outcome.kind === 'name') {
        setPhase('name');
      } else {
        setError(outcome.message);
        setPhase('code');
      }
    },
    [navigate],
  );

  const check = (candidate: string) => {
    checkSeq.current += 1;
    const seq = checkSeq.current;
    setPhase('checking');
    setError(null);
    void preflight(candidate).then((outcome) => apply(seq, outcome));
  };

  // Deep link: /join?room=482910 → initial phase is already 'checking'; run the lookup.
  useEffect(() => {
    if (!isRoomCode(deepLink)) return;
    checkSeq.current += 1;
    const seq = checkSeq.current;
    void preflight(deepLink).then((outcome) => apply(seq, outcome));
  }, [deepLink, apply]);

  const closeScanner = (focusCode: boolean) => {
    setScannerOpen(false);
    // After the modal restores focus to its trigger, move it to the code input instead.
    if (focusCode) window.setTimeout(() => document.getElementById(codeInputId)?.focus(), 60);
  };

  const join = (name: string) => {
    storage.setLastName(name);
    storage.setJoinedName(code, name);
    void navigate(`/room/${code}`, { replace: true });
  };

  return (
    <div className="flex min-h-dvh flex-col">
      {/* Phones: a light row over the card. md+: the full-bleed glass bar every in-room
          screen has (HostHeader, StudentWideHeader). No language switch (#20): the home page
          has it, and a QR join already follows the device's language. */}
      <header className={cn(wide && 'glass-bar sticky top-0 z-20 border-b border-line/70')}>
        <div className="safe-px mx-auto flex w-full max-w-md items-center justify-between pt-5 md:h-16 md:max-w-[1600px] md:pt-0 lg:px-8">
          <Link
            to="/"
            className="rounded-md transition-transform active:scale-95"
            aria-label={commonCopy.logoHome}
          >
            <Logo />
          </Link>
          <ThemeSwitch className="size-8 sm:size-9 lg:size-10" />
        </div>
      </header>
      <main className="safe-px mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-8 md:max-w-lg md:pb-[12vh] lg:max-w-xl">
        <Card variant="glass" className="overflow-hidden p-6 sm:p-8 md:p-10 lg:px-12 lg:py-12">
          <AnimatePresence mode="wait" initial={false}>
            {phase === 'name' ? (
              <m.div
                key="name"
                initial={{ opacity: 0, x: 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -24 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              >
                <button
                  type="button"
                  onClick={() => {
                    setPhase('code');
                    void navigate('/join', { replace: true });
                  }}
                  className="-mt-2 mb-3 inline-flex items-center gap-1 rounded-sm px-1 py-1 text-sm font-bold text-muted hover:text-ink"
                >
                  <ArrowLeft className="size-4" aria-hidden="true" />
                  {joinCopy.roomCode} <span className="tnum">{code}</span>
                </button>
                <NameEntry initialName={storage.lastName()} onSubmit={join} />
              </m.div>
            ) : (
              <m.div
                key="code"
                initial={{ opacity: 0, x: -24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 24 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                className="flex flex-col items-center text-center"
              >
                <h1 className="text-2xl font-extrabold tracking-tight md:text-3xl">
                  {joinCopy.title}
                </h1>
                <p className="mt-2 text-[15px] text-muted md:mt-3 md:text-base">{joinCopy.sub}</p>
                <div className="mt-7 w-full md:mt-9">
                  <CodeInput
                    value={code}
                    onChange={(v) => {
                      setCode(v);
                      if (error) setError(null);
                    }}
                    onComplete={check}
                    disabled={phase === 'checking'}
                    invalid={Boolean(error)}
                    autoFocus={!isRoomCode(deepLink)}
                    label={joinCopy.roomCode}
                    describedBy={errorId}
                    id={codeInputId}
                  />
                </div>
                <div id={errorId} className="mt-3 min-h-6 text-sm font-bold" aria-live="polite">
                  {phase === 'checking' ? (
                    <span className="inline-flex items-center gap-2 text-muted">
                      <Spinner /> {joinCopy.checking}
                    </span>
                  ) : error ? (
                    <span role="alert" className="text-danger">
                      {error}
                    </span>
                  ) : null}
                </div>

                <div
                  className="mt-4 flex w-full items-center gap-3 text-xs font-bold text-faint"
                  aria-hidden="true"
                >
                  <span className="h-px flex-1 bg-line" />
                  {joinCopy.or}
                  <span className="h-px flex-1 bg-line" />
                </div>
                <Button
                  variant="secondary"
                  size="lg"
                  block
                  className="mt-4"
                  icon={<QrCode className="size-5" aria-hidden="true" />}
                  onClick={() => setScannerOpen(true)}
                  disabled={phase === 'checking'}
                >
                  {joinCopy.scan}
                </Button>
              </m.div>
            )}
          </AnimatePresence>
        </Card>
      </main>

      <Modal
        open={scannerOpen}
        onClose={() => closeScanner(false)}
        title={joinCopy.scan}
        size="sm"
        footer={
          <Button variant="secondary" onClick={() => closeScanner(true)}>
            {joinCopy.typeCode}
          </Button>
        }
      >
        <Suspense
          fallback={
            <div className="grid aspect-square place-items-center">
              <Spinner className="text-3xl text-brand" label={commonCopy.loading} />
            </div>
          }
        >
          {scannerOpen ? (
            <QrScanner
              onDetected={(detected) => {
                setScannerOpen(false);
                setCode(detected);
                check(detected);
              }}
            />
          ) : null}
        </Suspense>
      </Modal>
    </div>
  );
}
