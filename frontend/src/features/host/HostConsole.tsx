import { useSoundPreference } from '@/hooks/useSoundPreference';
import { useLessonSounds } from '@/hooks/useLessonSounds';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { ConnectionBanner } from '@/components/ConnectionBanner';
import { Glyph } from '@/components/icons/Glyph';
import { Button } from '@/components/ui/Button';
import { ChatMonitor } from './ChatMonitor';
import { QrModal } from '@/components/QrModal';
import { useFeedback, type ConfirmOptions } from '@/components/ui/feedback-context';
import { useRoomSocket } from '@/hooks/useRoomSocket';
import { inviteUrl } from '@/lib/config';
import { RequestError } from '@/lib/socket';
import { storage } from '@/lib/storage';
import type { HostAction, TeacherView } from '@/types/protocol';
import { startDemoBots } from '../demo/demoBots';
import { DEMO_PLAN } from '../demo/demoScript';
import { ControlBar } from './ControlBar';
import { hostCopy } from './copy';
import { GroupsGrid } from './GroupsGrid';
import { HostHeader } from './HostHeader';
import { HostTerminal } from './HostPage';
import { LiveStats } from './LiveStats';
import { LessonSettings } from './LessonSettings';
import { LobbyPanel } from './LobbyPanel';
import { ParticipantsModal } from './ParticipantsModal';
import { PlanEditor } from './PlanEditor';
import { PrivacyContext } from './privacy-context';
import { SessionSummary } from './SessionSummary';
import { TimerControl } from './TimerControl';

export type BusyKey = HostAction['type'] | `remove:${string}` | `chat_delete:${number}` | null;

export function HostConsole({ roomCode, hostToken }: { roomCode: string; hostToken: string }) {
  const navigate = useNavigate();
  const { toast, confirm } = useFeedback();
  const hello = useCallback(
    () => ({ type: 'hello', role: 'host', hostToken }) as const,
    [hostToken],
  );
  const { view, connection, terminal, request, clockOffset } = useRoomSocket<TeacherView>({
    roomCode,
    hello,
    onUnsolicitedError: (_code, message) => toast(message, 'error'),
  });

  const [busy, setBusy] = useState<BusyKey>(null);
  const [privacy, setPrivacy] = useState(() => storage.privacy());
  const [qrOpen, setQrOpen] = useState(false);
  const [participantsOpen, setParticipantsOpen] = useState(false);
  const [chatGroupNo, setChatGroupNo] = useState<number | null>(null);
  const [closing, setClosing] = useState(false);
  const [planOpen, setPlanOpen] = useState(false);
  const [demo] = useState(() => storage.isDemo(roomCode));
  const url = inviteUrl(roomCode);

  // Demo mode: simulated students run in this tab for as long as the console is open.
  useEffect(() => {
    if (!demo) return;
    return startDemoBots(roomCode, storage.demoSeed(roomCode));
  }, [demo, roomCode]);

  // A fresh demo room shows off the lesson tools: a question plan, chat and the timer.
  const live = view !== null && connection === 'open';
  useEffect(() => {
    if (!demo || !live || storage.demoState(roomCode) !== 'new') return;
    storage.setDemo(roomCode, 'seeded');
    const items = DEMO_PLAN.map((title, i) => ({ id: `demo${i + 1}`, title }));
    void (async () => {
      for (const action of [
        { type: 'host.set_plan', items },
        { type: 'host.set_chat', enabled: true },
        { type: 'host.set_timer', autoStart: true, seconds: 120 },
      ] as const) {
        await request(action).catch(() => undefined);
      }
    })();
  }, [demo, live, roomCode, request]);

  useEffect(() => {
    document.title = view
      ? `${hostCopy.headerTitle(view.status, view.title)} — TeachLoop`
      : 'TeachLoop';
    return () => {
      document.title = 'TeachLoop — 理解度チェック＆教え合い';
    };
  }, [view]);

  /** Run a host action: optional confirmation, one at a time, errors as toasts. */
  const act = useCallback(
    async (
      action: HostAction,
      options?: { confirm?: ConfirmOptions; key?: BusyKey; success?: string },
    ) => {
      if (busy) return false;
      if (options?.confirm && !(await confirm(options.confirm))) return false;
      setBusy(options?.key ?? action.type);
      try {
        await request(action);
        if (options?.success) toast(options.success, 'success');
        return true;
      } catch (error) {
        toast(
          error instanceof RequestError
            ? error.message
            : '処理に失敗しました。もう一度お試しください。',
          'error',
        );
        return false;
      } finally {
        setBusy(null);
      }
    },
    [busy, confirm, request, toast],
  );

  const copyInvite = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(url);
      toast(hostCopy.copied, 'success');
    } catch {
      toast(hostCopy.copyFailed, 'error');
    }
  }, [toast, url]);

  // The monitor only makes sense while groups exist; it closes itself otherwise.
  const chatGroup =
    view?.status === 'MATCHED' && chatGroupNo !== null
      ? (view.groups.find((g) => g.groupNo === chatGroupNo) ?? null)
      : null;
  const watching = chatGroup?.groupNo ?? null;

  // Tell the server which group's messages this connection wants. Re-sent after every
  // reconnect, because the subscription lives on the connection.
  useEffect(() => {
    if (connection !== 'open') return;
    request({ type: 'host.watch_chat', groupNo: watching }).catch(() => undefined);
  }, [watching, connection, request]);

  const toggleChat = (enabled: boolean) =>
    void act(
      { type: 'host.set_chat', enabled },
      { success: enabled ? hostCopy.chat.on : hostCopy.chat.off },
    );

  const sendTeacherChat = async (text: string): Promise<boolean> => {
    if (watching === null) return false;
    try {
      await request({ type: 'host.chat_send', groupNo: watching, text });
      return true;
    } catch (error) {
      toast(error instanceof RequestError ? error.message : '送信に失敗しました。', 'error');
      return false;
    }
  };

  const togglePrivacy = () => {
    setPrivacy((on) => {
      storage.setPrivacy(!on);
      return !on;
    });
  };

  const closeRoom = async () => {
    setClosing(true);
    const ok = await act(
      { type: 'host.close_room' },
      {
        confirm: { ...(demo ? hostCopy.demo.endConfirm : hostCopy.confirm.close), tone: 'danger' },
      },
    );
    if (!ok) setClosing(false);
  };

  const groupSize = (size: number | null) =>
    void act(
      { type: 'host.set_group_size', size },
      view?.status === 'MATCHED' ? { success: hostCopy.groupSize.applyOnRematch } : undefined,
    );
  const toggleSound = (enabled: boolean) =>
    void act(
      { type: 'host.set_sound', enabled },
      { success: enabled ? hostCopy.sound.on : hostCopy.sound.off },
    );
  const deviceSound = useSoundPreference();

  // Sound cues for the teacher's screen (transitions only).
  const groupsKey =
    view?.status === 'MATCHED'
      ? `${view.round}:${view.groups.map((g) => g.members.map((m) => m.name).join(',')).join('|')}`
      : '';
  const moment = useMemo(
    () =>
      view
        ? {
            status: view.status,
            round: view.round,
            groupsKey,
            doneCount: view.doneGroups,
            lastOtherMessage: -1,
          }
        : null,
    [view, groupsKey],
  );
  useLessonSounds(moment);

  const timerSettings = (autoStart: boolean, seconds: number) =>
    void act({ type: 'host.set_timer', autoStart, seconds });

  // Our own close → back to the landing page with a toast instead of a terminal screen.
  useEffect(() => {
    if (terminal?.kind === 'closed' && closing) {
      storage.forgetHostToken(roomCode);
      storage.forgetDemo(roomCode);
      toast(hostCopy.terminal.closedToast, 'success');
      void navigate('/', { replace: true });
    }
    if (terminal?.kind === 'not_found' || terminal?.kind === 'unauthorized')
      storage.forgetHostToken(roomCode);
  }, [terminal, closing, roomCode, navigate, toast]);

  if (terminal) {
    if (terminal.kind === 'closed' && closing) return null;
    if (terminal.kind === 'unauthorized') return <HostTerminal kind="unauthorized" />;
    if (terminal.kind === 'not_found') return <HostTerminal kind="not_found" />;
    return <HostTerminal kind="closed" />;
  }

  const offline = connection !== 'open';

  return (
    <PrivacyContext.Provider value={privacy}>
      <ConnectionBanner state={connection} hasData={view !== null} />
      <div className="min-h-dvh pb-16">
        <HostHeader
          roomCode={roomCode}
          view={view}
          connection={connection}
          privacy={privacy}
          busy={busy}
          onTogglePrivacy={togglePrivacy}
          soundOn={deviceSound.on}
          onToggleSound={deviceSound.toggle}
          onShowQr={() => setQrOpen(true)}
          onCopyInvite={() => void copyInvite()}
          onShowParticipants={() => setParticipantsOpen(true)}
          onToggleLock={(locked) =>
            void act(
              { type: 'host.set_lock', locked },
              { success: locked ? hostCopy.lockedToast : hostCopy.unlockedToast },
            )
          }
          onCloseRoom={() => void closeRoom()}
        />

        <main className="safe-px mx-auto flex w-full max-w-[1600px] flex-col gap-4 pt-4 sm:gap-5 sm:pt-5 lg:px-8">
          {demo ? (
            <div className="flex items-center gap-3 rounded-xl bg-brand-soft/80 py-2.5 pr-2.5 pl-3.5 ring-1 ring-brand/20 ring-inset sm:py-3 sm:pr-3 sm:pl-5 print:hidden">
              <Glyph name="sparkle" className="size-5 text-brand sm:size-6" />
              <p className="min-w-0 flex-1 text-[13px] leading-snug text-ink-2 sm:text-sm">
                <b className="mr-2 font-extrabold text-brand-ink">{hostCopy.demo.banner}</b>
                <span className="sm:hidden">{hostCopy.demo.bannerShort}</span>
                <span className="hidden sm:inline">{hostCopy.demo.bannerBody}</span>
              </p>
              <Button
                size="sm"
                variant="secondary"
                className="shrink-0"
                onClick={() => void closeRoom()}
              >
                {hostCopy.demo.end}
              </Button>
            </div>
          ) : null}
          {!view ? (
            <ConsoleSkeleton />
          ) : (
            <>
              <div className="print:hidden">
                <ControlBar
                  view={view}
                  busy={busy}
                  offline={offline}
                  act={act}
                  onOpenPlan={() => {
                    if (!demo) setPlanOpen(true);
                  }}
                  locked={demo}
                />
              </div>
              {view.status === 'WAITING' ? (
                <LobbyPanel
                  view={view}
                  url={url}
                  onShowQr={() => setQrOpen(true)}
                  onShowParticipants={() => setParticipantsOpen(true)}
                  settings={
                    <LessonSettings
                      view={view}
                      busy={busy}
                      offline={offline}
                      onToggleChat={toggleChat}
                      onTimerSettings={timerSettings}
                      onGroupSize={groupSize}
                      onToggleSound={toggleSound}
                      onOpenPlan={() => {
                        if (!demo) setPlanOpen(true);
                      }}
                      planLocked={demo}
                    />
                  }
                />
              ) : null}
              {view.status === 'ANSWERING' || view.status === 'MATCHED' ? (
                <LiveStats view={view} />
              ) : null}
              {view.status === 'MATCHED' && view.groups.length > 0 ? (
                <GroupsGrid
                  view={view}
                  onOpenChat={setChatGroupNo}
                  onToggleChat={toggleChat}
                  chatBusy={busy === 'host.set_chat'}
                  offline={offline}
                  onGroupSize={groupSize}
                  groupSizeBusy={busy === 'host.set_group_size'}
                  timer={
                    <TimerControl
                      view={view}
                      clockOffset={clockOffset}
                      busy={busy}
                      offline={offline}
                      onStart={(seconds) => void act({ type: 'host.timer_start', seconds })}
                      onExtend={() => void act({ type: 'host.timer_extend', seconds: 60 })}
                      onStop={() =>
                        void act({ type: 'host.timer_stop' }, { success: hostCopy.timer.stopped })
                      }
                      onSettings={timerSettings}
                    />
                  }
                />
              ) : null}
              {view.status === 'ENDED' && view.summary ? (
                <SessionSummary summary={view.summary} roomCode={roomCode} />
              ) : null}
            </>
          )}
        </main>
      </div>

      <QrModal
        open={qrOpen}
        onClose={() => setQrOpen(false)}
        roomCode={roomCode}
        url={url}
        onCopy={() => void copyInvite()}
      />
      <ChatMonitor
        group={chatGroup}
        groups={view?.groups ?? []}
        watched={view?.watchedChat ?? null}
        chatEnabled={view?.chatEnabled ?? false}
        offline={offline}
        onClose={() => setChatGroupNo(null)}
        onNavigate={setChatGroupNo}
        onSend={sendTeacherChat}
        onDelete={(message) => {
          if (watching === null) return;
          void act(
            { type: 'host.chat_delete', groupNo: watching, messageId: message.id },
            {
              key: `chat_delete:${message.id}`,
              confirm: { ...hostCopy.chat.deleteConfirm(message.text), tone: 'danger' },
            },
          );
        }}
      />
      <PlanEditor
        open={planOpen}
        plan={view?.plan ?? []}
        onClose={() => setPlanOpen(false)}
        onSave={(items) => act({ type: 'host.set_plan', items })}
      />
      <ParticipantsModal
        open={participantsOpen}
        onClose={() => setParticipantsOpen(false)}
        view={view}
        busy={busy}
        onRemove={(p) =>
          void act(
            { type: 'host.remove_participant', participantId: p.id },
            {
              key: `remove:${p.id}`,
              confirm: { ...hostCopy.confirm.remove(p.name), tone: 'danger' },
              success: hostCopy.participantsModal.removed(p.name),
            },
          )
        }
      />
    </PrivacyContext.Provider>
  );
}

function ConsoleSkeleton() {
  return (
    <div className="flex flex-col gap-5" role="status" aria-label="読み込み中">
      <div className="h-36 animate-pulse rounded-xl bg-surface-2" />
      <div className="h-72 animate-pulse rounded-xl bg-surface-2" />
    </div>
  );
}
