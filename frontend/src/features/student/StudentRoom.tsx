import { AnimatePresence, m } from 'motion/react';
import { sound } from '@/lib/sound';
import { useSoundPreference } from '@/hooks/useSoundPreference';
import { useLessonSounds } from '@/hooks/useLessonSounds';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ConnectionBanner } from '@/components/ConnectionBanner';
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
import { STUDENT_WIDE_QUERY, useMediaQuery } from '@/lib/useMediaQuery';
import { StudentPhoneHeader, StudentWideHeader } from './StudentHeader';
import { SquadOfferPrompt, type SquadActions } from './Squad';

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
  const [sending, setSending] = useState<
    Choice | 'done' | 'rename' | 'call' | 'peer' | 'join' | 'respond' | 'finish' | null
  >(null);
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

  // おたすけ隊 (helper side): shown once the student's own group is done.
  const squad = view?.status === 'MATCHED' ? view.squad : null;
  const offer = squad?.status === 'offered' ? squad.offer : null;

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
            // おたすけ隊: a new offer rings like a call (it needs an answer within seconds).
            latestCall: offer?.expiresAt ?? 0,
          }
        : null,
    [view, info, soundKey, lastOtherMessage, offer],
  );
  useLessonSounds(moment);
  const wide = useMediaQuery(STUDENT_WIDE_QUERY);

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

  /** A visiting helper writes in the chat of the group they are with. */
  const sendVisitChat = async (text: string): Promise<boolean> => {
    try {
      await request({ type: 'student.chat_send', text, visit: true });
      return true;
    } catch (error) {
      toast(error instanceof RequestError ? error.message : commonCopy.sendFailed, 'error');
      return false;
    }
  };

  const squadActions: SquadActions = {
    sending: sending === 'join' || sending === 'respond' || sending === 'finish' ? sending : null,
    disabled: connection !== 'open',
    onJoin: (active) => void send({ type: 'student.squad_join', active }, 'join'),
    onRespond: (groupNo, accept) =>
      void send({ type: 'student.squad_respond', groupNo, accept }, 'respond').then((ok) => {
        if (ok && accept) sound.play('select');
      }),
    onFinish: () => void send({ type: 'student.squad_finish' }, 'finish'),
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

  const context = view
    ? view.status === 'WAITING'
      ? studentCopy.topBar.waitingBadge
      : view.title
    : studentCopy.misc.loading;
  const soundOn = soundPref.on && (view?.soundEnabled ?? true);
  const headerProps = {
    roomCode,
    name: `${displayName}${studentCopy.topBar.nameSuffix}`,
    context,
    isQuestion: view !== null && view.status !== 'WAITING',
    soundOn,
    soundLocked: view ? !view.soundEnabled : false,
    soundLabel,
    onToggleSound: soundPref.toggle,
  };

  const body = (
    <div className="relative flex flex-1 flex-col px-5 py-7 sm:px-7 md:px-8 md:py-8 lg:px-10 lg:py-10 xl:px-14 xl:py-12 lg:viewport-lock:min-h-0 lg:viewport-lock:py-6 xl:viewport-lock:px-10 xl:viewport-lock:py-8 lg:short:viewport-lock:py-5">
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
            className="flex flex-1 flex-col lg:viewport-lock:min-h-0"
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
                onCancel={rechoosing && view.myAnswer ? () => setRechoosing(false) : undefined}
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
                // No sound of its own: the group-done cue plays once everyone is in.
                onCheck={(checked) => {
                  void send({ type: 'student.group_done', checked }, 'done');
                }}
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
                helpCallEnabled={view.helpCallEnabled}
                peer={
                  view.helperSquadEnabled
                    ? {
                        sending: sending === 'peer',
                        onCall: (active) =>
                          void send({ type: 'student.peer_call', active }, 'peer'),
                      }
                    : null
                }
                squad={
                  view.squad
                    ? { ...squadActions, view: view.squad, helpedCount: view.helpedCount }
                    : null
                }
                onVisitChatSend={sendVisitChat}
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
                helpedCount={view.helpedCount}
                record={view.record ?? []}
                name={displayName}
                roomCode={roomCode}
              />
            )}
          </m.div>
        </AnimatePresence>
      )}
    </div>
  );

  return (
    // Wide MatchResult beside its chat panel fits one screen like the teacher's console:
    // the frame locks to the viewport (min-h-0 down the chain) and only the left column
    // and the chat thread scroll inside it. Every other screen scrolls the page.
    <div className="flex min-h-dvh flex-col lg:viewport-lock:h-dvh lg:viewport-lock:overflow-hidden">
      <ConnectionBanner state={connection} hasData={view !== null} />
      {wide ? (
        // Tablets, Chromebooks, desktops: the teacher console's proportions — a full-bleed
        // bar on top and a workspace as wide as the console's, never an enlarged phone.
        <>
          <StudentWideHeader {...headerProps} />
          <main className="safe-px safe-pb mx-auto flex w-full max-w-[1600px] flex-1 flex-col gap-4 pt-5 lg:gap-5 lg:px-8 lg:pt-6 lg:viewport-lock:min-h-0 lg:short:viewport-lock:gap-3 lg:short:viewport-lock:pt-4">
            <StepBar current={step.current} allDone={step.allDone} />
            {/* overflow-clip (not hidden) so the wide layouts' sticky columns still stick. */}
            <Card
              variant="glass"
              className="flex flex-1 flex-col overflow-clip lg:viewport-lock:min-h-0"
            >
              {body}
            </Card>
          </main>
        </>
      ) : (
        <div className="safe-px safe-pb mx-auto flex w-full max-w-md flex-1 flex-col gap-3 pt-4">
          <StudentPhoneHeader {...headerProps} />
          <StepBar current={step.current} allDone={step.allDone} />
          <Card variant="glass" className="flex flex-1 flex-col overflow-clip">
            {!renaming ? (
              <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3">
                <span className="min-w-0 truncate font-extrabold">
                  {displayName}
                  {studentCopy.topBar.nameSuffix}
                </span>
                <span className="max-w-[55%] shrink-0 truncate rounded-full bg-brand-soft px-3 py-1 text-xs font-bold text-brand-ink">
                  {context}
                </span>
              </div>
            ) : null}
            {body}
          </Card>
        </div>
      )}
      <SquadOfferPrompt
        offer={offer}
        clockOffset={clockOffset}
        sending={squadActions.sending}
        disabled={squadActions.disabled}
        onRespond={squadActions.onRespond}
      />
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
