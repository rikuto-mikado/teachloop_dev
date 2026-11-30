import { AnimatePresence, m } from 'motion/react';
import { sound } from '@/lib/sound';
import { useSoundPreference } from '@/hooks/useSoundPreference';
import { useLessonSounds } from '@/hooks/useLessonSounds';
import { Glyph } from '@/components/icons/Glyph';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import { ConnectionBanner } from '@/components/ConnectionBanner';
import { Logo, LogoMark } from '@/components/Logo';
import { Card } from '@/components/ui/Card';
import { useFeedback } from '@/components/ui/feedback-context';
import { StepBar } from '@/components/ui/StepBar';
import { useRoomSocket } from '@/hooks/useRoomSocket';
import { RequestError } from '@/lib/socket';
import { storage } from '@/lib/storage';
import type { Choice, StudentAction, StudentView } from '@/types/protocol';
import { AnswerWait } from './AnswerWait';
import { ChoicePick } from './ChoicePick';
import { studentCopy } from './copy';
import { Ended } from './Ended';
import { FindPartner } from './FindPartner';
import { Lobby } from './Lobby';
import { stepFor, studentScreen } from './logic';
import { MatchResult } from './MatchResult';
import { NameEntry } from './NameEntry';
import { NoMatch } from './NoMatch';
import { StudentTerminal } from './StudentPage';
import { commonCopy } from '@/lib/commonCopy';
import { LanguageSwitch } from '@/components/LanguageSwitch';
import { ThemeSwitch } from '@/components/ThemeSwitch';

export function StudentRoom({
  roomCode,
  studentId,
  initialName,
}: {
  roomCode: string;
  studentId: string;
  initialName: string;
}) {
  const { toast } = useFeedback();
  const [name, setName] = useState(initialName);
  const nameRef = useRef(initialName);
  useEffect(() => {
    nameRef.current = name;
  }, [name]);
  const hello = useCallback(
    () => ({ type: 'hello', role: 'student', studentId, name: nameRef.current }) as const,
    [studentId],
  );
  const { view, connection, terminal, request, clockOffset } = useRoomSocket<StudentView>({
    roomCode,
    hello,
    onUnsolicitedError: (_code, message) => toast(message, 'error'),
  });

  // Purely local UI state (CLAUDE.md §12).
  const [rechoosing, setRechoosing] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [sending, setSending] = useState<Choice | 'done' | 'rename' | 'call' | null>(null);
  // もう一回チェック has its own sending state: it must not dim the first-answer cards.
  const [recheckSending, setRecheckSending] = useState<Choice | null>(null);

  // Re-choose mode is cancelled automatically when round or status changes.
  const phaseKey = view ? `${view.round}:${view.status}` : '';
  const [trackedKey, setTrackedKey] = useState(phaseKey);
  if (trackedKey !== phaseKey) {
    setTrackedKey(phaseKey);
    if (rechoosing) setRechoosing(false);
  }

  // The full-screen group mark opens by itself when new groups are announced (also on a
  // rematch), but not when the page is (re)loaded mid-activity. Derived during render.
  const info = view?.status === 'MATCHED' ? view.matchInfo : null;
  const findable = info !== null && info.groupType !== 'all_help' && info.partners.length > 0;
  const groupKey = findable
    ? `${view?.round}:${info.groupNo}:${info.partners.map((p) => p.name).join('|')}`
    : '';
  const [seenGroupKey, setSeenGroupKey] = useState<string | null>(null);
  const [findOpen, setFindOpen] = useState(false);
  if (view && seenGroupKey === null) {
    setSeenGroupKey(groupKey);
  } else if (view && seenGroupKey !== groupKey) {
    setSeenGroupKey(groupKey);
    setFindOpen(groupKey !== '');
  }

  // Sound: the teacher can silence every student device; each student can mute theirs.
  const soundPref = useSoundPreference(view?.soundEnabled ?? true);
  const chat = info?.chat ?? null;
  const lastOtherMessage = chat
    ? chat.reduce((max, m) => (!m.mine && m.id > max ? m.id : max), 0)
    : 0;
  const soundKey = info
    ? `${view?.round}:${info.groupNo}:${info.partners.map((p) => p.name).join('|')}`
    : '';
  const moment = useMemo(
    () =>
      view
        ? {
            status: view.status,
            round: view.round,
            groupsKey: soundKey,
            doneCount: info?.done ? 1 : 0,
            lastOtherMessage,
          }
        : null,
    [view, info, soundKey, lastOtherMessage],
  );
  useLessonSounds(moment);

  // Vibrate only on the transition into MATCHED with a group (not on every render).
  const prevStatus = useRef<StudentView['status'] | null>(null);
  useEffect(() => {
    if (!view) return;
    if (
      prevStatus.current !== null &&
      prevStatus.current !== 'MATCHED' &&
      view.status === 'MATCHED' &&
      view.matchInfo
    ) {
      try {
        if ('vibrate' in navigator) navigator.vibrate(200);
      } catch {
        /* unsupported */
      }
    }
    prevStatus.current = view.status;
  }, [view]);

  // Keep the stored identity in sync with the server (e.g. after a rename in another tab),
  // so the next reconnect's hello carries the current name.
  const serverName = view?.myName ?? '';
  useEffect(() => {
    if (serverName && serverName !== nameRef.current) {
      nameRef.current = serverName;
      storage.setJoinedName(roomCode, serverName);
    }
  }, [serverName, roomCode]);

  const send = async (
    action: StudentAction,
    marker: NonNullable<typeof sending>,
  ): Promise<boolean> => {
    if (sending) return false;
    setSending(marker);
    try {
      await request(action);
      return true;
    } catch (error) {
      toast(error instanceof RequestError ? error.message : commonCopy.sendFailedRetry, 'error');
      return false;
    } finally {
      setSending(null);
    }
  };

  const sendRecheck = async (choice: Choice): Promise<boolean> => {
    if (recheckSending) return false;
    setRecheckSending(choice);
    try {
      await request({ type: 'student.recheck', choice });
      sound.play('select');
      return true;
    } catch (error) {
      toast(error instanceof RequestError ? error.message : commonCopy.sendFailedRetry, 'error');
      return false;
    } finally {
      setRecheckSending(null);
    }
  };

  /** Chat has its own sending state (in the composer) and must not block other actions. */
  const sendChat = async (text: string): Promise<boolean> => {
    try {
      await request({ type: 'student.chat_send', text });
      return true;
    } catch (error) {
      toast(error instanceof RequestError ? error.message : commonCopy.sendFailed, 'error');
      return false;
    }
  };

  if (terminal) {
    if (terminal.kind === 'unauthorized')
      return <StudentTerminal kind="rejected" roomCode={roomCode} />;
    if (terminal.kind === 'rejected')
      return <StudentTerminal kind="rejected" roomCode={roomCode} message={terminal.message} />;
    if (terminal.kind === 'removed') storage.forgetJoined(roomCode);
    return <StudentTerminal kind={terminal.kind} roomCode={roomCode} />;
  }

  const screen = view ? studentScreen(view, rechoosing) : null;
  const step = screen ? stepFor(screen) : { current: 1 as const, allDone: false };
  const offline = connection !== 'open';
  const displayName = serverName || name;
  const soundLabel =
    view && !view.soundEnabled
      ? studentCopy.sound.offByTeacher
      : soundPref.on
        ? studentCopy.sound.on
        : studentCopy.sound.off;

  return (
    <div className="flex min-h-dvh flex-col">
      <ConnectionBanner state={connection} hasData={view !== null} />
      <div className="safe-px safe-pb mx-auto flex w-full max-w-md flex-1 flex-col gap-3 pt-4">
        <div className="flex items-center justify-between gap-2 px-1">
          {/* Narrow phones: the mark alone, so room code + theme + language + sound fit. */}
          <Link
            to="/"
            aria-label={commonCopy.logoHome}
            className="-m-1 rounded-md p-1 transition-transform active:scale-95"
          >
            <Logo size="sm" className="max-[399px]:hidden" />
            <LogoMark className="size-7 min-[400px]:hidden" />
          </Link>
          <span className="flex items-center gap-1.5">
            <span className="tnum text-xs font-bold whitespace-nowrap text-faint">
              {studentCopy.misc.room(roomCode)}
            </span>
            <ThemeSwitch className="size-8" />
            <LanguageSwitch compact className="h-8" />
            <button
              type="button"
              onClick={soundPref.toggle}
              disabled={view ? !view.soundEnabled : false}
              aria-pressed={soundPref.on && (view?.soundEnabled ?? true)}
              aria-label={soundLabel}
              title={soundLabel}
              className="grid size-9 place-items-center rounded-full text-muted transition-colors hover:bg-surface-2 hover:text-ink disabled:opacity-50"
            >
              <Glyph
                name={soundPref.on && (view?.soundEnabled ?? true) ? 'soundOn' : 'soundOff'}
                className="size-5"
              />
            </button>
          </span>
        </div>
        <StepBar current={step.current} allDone={step.allDone} />

        <Card variant="glass" className="flex flex-1 flex-col overflow-hidden">
          {!renaming ? (
            <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3">
              <span className="min-w-0 truncate font-extrabold">
                {displayName}
                {studentCopy.topBar.nameSuffix}
              </span>
              <span className="max-w-[55%] shrink-0 truncate rounded-full bg-brand-soft px-3 py-1 text-xs font-bold text-brand-ink">
                {view
                  ? view.status === 'WAITING'
                    ? studentCopy.topBar.waitingBadge
                    : view.title
                  : studentCopy.misc.loading}
              </span>
            </div>
          ) : null}

          <div className="relative flex flex-1 flex-col px-5 py-7 sm:px-7">
            {!view || !screen ? (
              <LoadingSkeleton />
            ) : renaming ? (
              <NameEntry
                mode="rename"
                initialName={displayName}
                busy={sending === 'rename'}
                onCancel={() => setRenaming(false)}
                onSubmit={(newName) => {
                  void send({ type: 'student.rename', name: newName }, 'rename').then((ok) => {
                    if (!ok) return;
                    setName(newName);
                    storage.setJoinedName(roomCode, newName);
                    storage.setLastName(newName);
                    setRenaming(false);
                    toast(studentCopy.renamed, 'success');
                  });
                }}
              />
            ) : (
              <AnimatePresence mode="wait" initial={false}>
                <m.div
                  key={screen}
                  className="flex flex-1 flex-col"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                >
                  {screen === 'lobby' ? (
                    <Lobby count={view.totalJoined} onRename={() => setRenaming(true)} />
                  ) : screen === 'choose' ? (
                    <ChoicePick
                      title={view.title}
                      current={rechoosing ? view.myAnswer : null}
                      sending={sending}
                      disabled={offline}
                      onPick={(choice) => {
                        void send({ type: 'student.answer', choice }, choice).then((ok) => {
                          if (!ok) return;
                          sound.play('select');
                          setRechoosing(false);
                        });
                      }}
                      onCancel={
                        rechoosing && view.myAnswer ? () => setRechoosing(false) : undefined
                      }
                    />
                  ) : screen === 'wait' && view.myAnswer ? (
                    <AnswerWait
                      title={view.title}
                      answered={view.totalAnswered}
                      joined={view.totalJoined}
                      myAnswer={view.myAnswer}
                      onRechoose={() => setRechoosing(true)}
                    />
                  ) : screen === 'match' && view.matchInfo ? (
                    <MatchResult
                      key={view.round}
                      title={view.title}
                      info={view.matchInfo}
                      sending={sending === 'done'}
                      disabled={offline}
                      onDone={() => void send({ type: 'student.group_done' }, 'done')}
                      onChatSend={sendChat}
                      timer={view.timer}
                      clockOffset={clockOffset}
                      onFind={findable ? () => setFindOpen(true) : null}
                      recheck={
                        view.recheckEnabled
                          ? {
                              value: view.myRecheck,
                              sending: recheckSending,
                              onPick: sendRecheck,
                            }
                          : null
                      }
                      callSending={sending === 'call'}
                      onCall={(active) => {
                        void send({ type: 'student.help_call', active }, 'call');
                      }}
                    />
                  ) : screen === 'noMatch' ? (
                    <NoMatch />
                  ) : (
                    <Ended
                      finalRecheck={
                        view.finalRecheck
                          ? {
                              title: view.finalRecheck.title,
                              value: view.myRecheck,
                              sending: recheckSending,
                              disabled: offline,
                              onPick: sendRecheck,
                            }
                          : null
                      }
                      onRename={() => setRenaming(true)}
                      record={view.record ?? []}
                      name={displayName}
                      roomCode={roomCode}
                    />
                  )}
                </m.div>
              </AnimatePresence>
            )}
          </div>
        </Card>
      </div>
      {info && findable ? (
        <FindPartner
          open={findOpen}
          onClose={() => setFindOpen(false)}
          groupNo={info.groupNo}
          partners={info.partners}
        />
      ) : null}
    </div>
  );
}

function LoadingSkeleton() {
  return (
    <div
      className="flex flex-1 flex-col items-center gap-4 py-6"
      role="status"
      aria-label={commonCopy.loading}
    >
      <div className="h-7 w-48 animate-pulse rounded-md bg-surface-3" />
      <div className="h-4 w-64 animate-pulse rounded-md bg-surface-3" />
      <div className="mt-4 h-20 w-full animate-pulse rounded-lg bg-surface-2" />
      <div className="h-20 w-full animate-pulse rounded-lg bg-surface-2" />
    </div>
  );
}
