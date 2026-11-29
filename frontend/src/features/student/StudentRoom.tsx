import { AnimatePresence, m } from 'motion/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ConnectionBanner } from '@/components/ConnectionBanner';
import { Logo } from '@/components/Logo';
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
import { Lobby } from './Lobby';
import { stepFor, studentScreen } from './logic';
import { MatchResult } from './MatchResult';
import { NameEntry } from './NameEntry';
import { NoMatch } from './NoMatch';
import { StudentTerminal } from './StudentPage';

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
  const { view, connection, terminal, request } = useRoomSocket<StudentView>({
    roomCode,
    hello,
    onUnsolicitedError: (_code, message) => toast(message, 'error'),
  });

  // Purely local UI state (CLAUDE.md §12).
  const [rechoosing, setRechoosing] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [sending, setSending] = useState<Choice | 'done' | 'rename' | null>(null);

  // Re-choose mode is cancelled automatically when round or status changes.
  const phaseKey = view ? `${view.round}:${view.status}` : '';
  const [trackedKey, setTrackedKey] = useState(phaseKey);
  if (trackedKey !== phaseKey) {
    setTrackedKey(phaseKey);
    if (rechoosing) setRechoosing(false);
  }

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
      toast(
        error instanceof RequestError
          ? error.message
          : '送信に失敗しました。もう一度押してください。',
        'error',
      );
      return false;
    } finally {
      setSending(null);
    }
  };

  /** Chat has its own sending state (in the composer) and must not block other actions. */
  const sendChat = async (text: string): Promise<boolean> => {
    try {
      await request({ type: 'student.chat_send', text });
      return true;
    } catch (error) {
      toast(error instanceof RequestError ? error.message : '送信に失敗しました。', 'error');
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

  return (
    <div className="flex min-h-dvh flex-col">
      <ConnectionBanner state={connection} hasData={view !== null} />
      <div className="safe-px safe-pb mx-auto flex w-full max-w-md flex-1 flex-col gap-3 pt-4">
        <div className="flex items-center justify-between px-1">
          <Logo size="sm" />
          <span className="tnum text-xs font-bold text-faint">部屋 {roomCode}</span>
        </div>
        <StepBar current={step.current} allDone={step.allDone} />

        <Card className="flex flex-1 flex-col overflow-hidden">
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
                  : '読み込み中...'}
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
                          if (ok) setRechoosing(false);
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
                    />
                  ) : screen === 'noMatch' ? (
                    <NoMatch />
                  ) : (
                    <Ended onRename={() => setRenaming(true)} />
                  )}
                </m.div>
              </AnimatePresence>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}

function LoadingSkeleton() {
  return (
    <div
      className="flex flex-1 flex-col items-center gap-4 py-6"
      role="status"
      aria-label="読み込み中"
    >
      <div className="h-7 w-48 animate-pulse rounded-md bg-surface-3" />
      <div className="h-4 w-64 animate-pulse rounded-md bg-surface-3" />
      <div className="mt-4 h-20 w-full animate-pulse rounded-lg bg-surface-2" />
      <div className="h-20 w-full animate-pulse rounded-lg bg-surface-2" />
    </div>
  );
}
