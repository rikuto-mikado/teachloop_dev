import { useSoundPreference } from '@/hooks/useSoundPreference';
import { useLessonSounds } from '@/hooks/useLessonSounds';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { ConnectionBanner } from '@/components/ConnectionBanner';
import { Glyph } from '@/components/icons/Glyph';
import { ChatMonitor } from './ChatMonitor';
import { QrModal } from '@/components/QrModal';
import { useFeedback, type ConfirmOptions } from '@/components/ui/feedback-context';
import { useRoomSocket } from '@/hooks/useRoomSocket';
import { inviteUrl } from '@/lib/config';
import { useServerNow } from '@/lib/countdown';
import { RequestError } from '@/lib/socket';
import { storage } from '@/lib/storage';
import type { HostAction, TeacherView } from '@/types/protocol';
import { demoPlan } from '../demo/demoPlan';
import { ClassBar } from './ClassBar';
import { ControlBar } from './ControlBar';
import { hostCopy } from './copy';
import { GroupsGrid } from './GroupsGrid';
import { HelpCalls } from './HelpCalls';
import { HostHeader } from './HostHeader';
import { HostTerminal } from './HostPage';
import { LiveStats } from './LiveStats';
import { groupCardId, openCalls } from './logic';
import { LessonSettings } from './LessonSettings';
import { LobbyPanel } from './LobbyPanel';
import { ParticipantsModal } from './ParticipantsModal';
import { PlanEditor } from './PlanEditor';
import { PrivacyContext } from './privacy-context';
import { SessionSummary } from './SessionSummary';
import { SquadStatus } from './SquadStatus';
import { StatsCompact } from './StatsCompact';
import { TimerControl } from './TimerControl';
import { commonCopy } from '@/lib/commonCopy';
import { useLang } from '@/lib/i18n';
import { useMediaQuery, WIDE_QUERY } from '@/lib/useMediaQuery';

/** The phone calls card (the class bar's 呼び出し tile scrolls back to it). */
const CALLS_ID = 'help-calls-phone';

export type BusyKey =
  HostAction['type'] | `remove:${string}` | `chat_delete:${number}` | `help:${number}` | null;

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
  const wide = useMediaQuery(WIDE_QUERY);
  const url = inviteUrl(roomCode);

  // Demo mode: simulated students run in this tab for as long as the console is open.
  // Loaded on demand, so a real class never downloads the simulated one. They may read the
  // latest view (おたすけ隊: is a real student on standby, which groups have one).
  const viewRef = useRef(view);
  useEffect(() => {
    viewRef.current = view;
  }, [view]);
  useEffect(() => {
    if (!demo) return;
    let stop: (() => void) | null = null;
    let cancelled = false;
    void import('../demo/demoBots').then(({ startDemoBots }) => {
      if (cancelled) return;
      stop = startDemoBots(
        roomCode,
        storage.demoSeed(roomCode),
        storage.demoLang(roomCode),
        () => viewRef.current,
      );
    });
    return () => {
      cancelled = true;
      stop?.();
    };
  }, [demo, roomCode]);

  // A fresh demo room shows off the lesson tools: a question plan, chat, the timer and
  // おたすけ隊 (all still switchable live, like in a real class).
  const live = view !== null && connection === 'open';
  useEffect(() => {
    if (!demo || !live || storage.demoState(roomCode) !== 'new') return;
    storage.setDemo(roomCode, 'seeded');
    const items = demoPlan(storage.demoLang(roomCode)).map((title, i) => ({
      id: `demo${i + 1}`,
      title,
    }));
    void (async () => {
      for (const action of [
        { type: 'host.set_plan', items },
        { type: 'host.set_chat', enabled: true },
        { type: 'host.set_timer', autoStart: true, seconds: 120 },
        { type: 'host.set_recheck', enabled: true },
        { type: 'host.set_avoid_repeat', enabled: true },
        { type: 'host.set_helper_squad', enabled: true },
      ] as const) {
        await request(action).catch(() => undefined);
      }
    })();
  }, [demo, live, roomCode, request]);

  // 先生をよぶ: open calls, oldest first.
  const lang = useLang();
  const calls = useMemo(() => (view?.status === 'MATCHED' ? openCalls(view.groups) : []), [view]);
  // おたすけ隊 shows "since when" too: keep the clock ticking while any request is open.
  const peerActive = view?.status === 'MATCHED' && view.groups.some((g) => g.peerHelp !== null);
  const serverNow = useServerNow(calls.length > 0 || peerActive, clockOffset);

  useEffect(() => {
    document.title = view
      ? `${calls.length > 0 ? hostCopy.helpCalls.documentTitle : ''}${hostCopy.headerTitle(view.status, view.title)} — TeachLoop`
      : 'TeachLoop';
    return () => {
      document.title = commonCopy.documentTitle;
    };
  }, [view, calls.length, lang]);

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
        toast(error instanceof RequestError ? error.message : commonCopy.actionFailed, 'error');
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
      toast(error instanceof RequestError ? error.message : commonCopy.sendFailed, 'error');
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

  const toggleRecheck = (enabled: boolean) =>
    void act(
      { type: 'host.set_recheck', enabled },
      { success: enabled ? hostCopy.recheck.on : hostCopy.recheck.off },
    );
  const toggleAvoidRepeat = (enabled: boolean) =>
    void act(
      { type: 'host.set_avoid_repeat', enabled },
      {
        success:
          view?.status === 'MATCHED'
            ? hostCopy.avoidRepeat.applyOnRematch
            : enabled
              ? hostCopy.avoidRepeat.on
              : hostCopy.avoidRepeat.off,
      },
    );
  // Turning a tool off mid-class closes what is open, so ask first when something is.
  const toggleHelpCall = (enabled: boolean) =>
    void act(
      { type: 'host.set_help_call', enabled },
      {
        success: enabled ? hostCopy.helpCall.on : hostCopy.helpCall.off,
        confirm:
          !enabled && calls.length > 0
            ? { ...hostCopy.helpCall.offConfirm(calls.length), tone: 'danger' }
            : undefined,
      },
    );
  const toggleSquad = (enabled: boolean) => {
    const open =
      view?.status === 'MATCHED' ? view.groups.filter((g) => g.peerHelp !== null).length : 0;
    void act(
      { type: 'host.set_helper_squad', enabled },
      {
        success: enabled ? hostCopy.squad.on : hostCopy.squad.off,
        confirm:
          !enabled && open > 0 ? { ...hostCopy.squad.offConfirm(open), tone: 'danger' } : undefined,
      },
    );
  };
  const resolveHelp = (groupNo: number) =>
    void act({ type: 'host.help_resolve', groupNo }, { key: `help:${groupNo}` });
  const busyHelpGroup = busy?.startsWith('help:') ? Number(busy.slice(5)) : null;

  /** Scroll to a group's card and flash it once (from the call bar). */
  const jumpToGroup = (groupNo: number) => {
    const card = document.getElementById(groupCardId(groupNo));
    if (!card) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    card.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
    card.focus({ preventScroll: true });
    card.classList.remove('animate-card-flash');
    card.getBoundingClientRect(); // force a reflow: restarts the animation on a second tap
    card.classList.add('animate-card-flash');
    card.addEventListener('animationend', () => card.classList.remove('animate-card-flash'), {
      once: true,
    });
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
            latestCall: calls.reduce((max, g) => Math.max(max, g.helpCalledAt ?? 0), 0),
          }
        : null,
    [view, groupsKey, calls],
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
  const inClass = view?.status === 'ANSWERING' || view?.status === 'MATCHED';
  const timerActions = {
    onStart: (seconds: number) => void act({ type: 'host.timer_start', seconds }),
    onExtend: () => void act({ type: 'host.timer_extend', seconds: 60 }),
    onStop: () => void act({ type: 'host.timer_stop' }, { success: hostCopy.timer.stopped }),
    onSettings: timerSettings,
  };
  const openPlan = () => {
    if (!demo) setPlanOpen(true);
  };
  const jumpToCalls = () => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document
      .getElementById(CALLS_ID)
      ?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  };

  return (
    <PrivacyContext.Provider value={privacy}>
      <ConnectionBanner state={connection} hasData={view !== null} />
      {/* Bottom padding clears the phone action dock in class (--dock-h, 0 elsewhere). */}
      <div className="flex min-h-dvh flex-col pb-[calc(1.5rem+var(--dock-h))]">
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
          inClass={inClass}
          demo={demo}
          onEndDemo={() => void closeRoom()}
          onEnd={() =>
            void act({ type: 'host.end' }, { confirm: { ...hostCopy.confirm.end, tone: 'danger' } })
          }
          onReset={() =>
            void act(
              { type: 'host.reset' },
              { confirm: { ...hostCopy.confirm.reset, tone: 'danger' } },
            )
          }
        />

        <main className="safe-px mx-auto flex w-full max-w-[1600px] flex-1 flex-col gap-4 pt-4 sm:gap-5 sm:pt-5 lg:px-8">
          {/* In class the banner folds into a 「デモ」 pill in the header. */}
          {demo && !inClass ? (
            // Informative only: デモを終了 lives once, in the header's top-right corner.
            <div className="flex items-center gap-3 rounded-xl bg-brand-soft/80 px-3.5 py-2.5 ring-1 ring-brand/20 ring-inset sm:px-5 sm:py-3 print:hidden">
              <Glyph name="sparkle" className="size-5 shrink-0 text-brand sm:size-6" />
              <p className="min-w-0 flex-1 text-[13px] leading-snug text-ink-2 sm:text-sm">
                <b className="mr-2 font-extrabold text-brand-ink">{hostCopy.demo.banner}</b>
                <span className="sm:hidden">{hostCopy.demo.bannerShort}</span>
                <span className="hidden sm:inline">{hostCopy.demo.bannerBody}</span>
              </p>
            </div>
          ) : null}
          {!view ? (
            <ConsoleSkeleton />
          ) : (
            <>
              {view.status === 'WAITING' ? (
                // Lobby: the control bar and the waiting room on the left, 授業の設定 as a
                // sidebar on the right, all on one screen (no scrolling on a 1366×768 laptop).
                <div className="grid gap-4 sm:gap-5 lg:flex-1 lg:grid-cols-[minmax(0,1fr)_minmax(21rem,25rem)] lg:grid-rows-[auto_minmax(0,1fr)]">
                  <div className="min-w-0 lg:col-start-1 lg:row-start-1 print:hidden">
                    <ControlBar
                      view={view}
                      busy={busy}
                      offline={offline}
                      act={act}
                      onOpenPlan={openPlan}
                      locked={demo}
                    />
                  </div>
                  <LobbyPanel
                    // h-0 + min-h-full: the card takes exactly the row's height and never
                    // grows it, however many students join (the seats scroll inside).
                    className="lg:col-start-1 lg:row-start-2 lg:h-0 lg:min-h-full"
                    view={view}
                    url={url}
                    onShowQr={() => setQrOpen(true)}
                    onShowParticipants={() => setParticipantsOpen(true)}
                  />
                  <LessonSettings
                    className="lg:col-start-2 lg:row-span-2 lg:row-start-1"
                    view={view}
                    busy={busy}
                    offline={offline}
                    onToggleChat={toggleChat}
                    onTimerSettings={timerSettings}
                    onGroupSize={groupSize}
                    onToggleSound={toggleSound}
                    onToggleRecheck={toggleRecheck}
                    onToggleAvoidRepeat={toggleAvoidRepeat}
                    onToggleHelpCall={toggleHelpCall}
                    onToggleSquad={toggleSquad}
                    onOpenPlan={openPlan}
                    planLocked={demo}
                  />
                </div>
              ) : inClass ? (
                // In class: one calm bar (question, progress, the next action), then the
                // class itself. MATCHED: the groups fill the screen (their own scrolling
                // frame) beside the calls queue and the timer. ANSWERING: the live answers.
                <div className="flex flex-col gap-3 sm:gap-5 lg:min-h-[30rem] lg:flex-1">
                  <ClassBar
                    view={view}
                    busy={busy}
                    offline={offline}
                    act={act}
                    clockOffset={clockOffset}
                    callCount={calls.length}
                    onJumpToCalls={jumpToCalls}
                    onOpenPlan={openPlan}
                    locked={demo}
                    timer={timerActions}
                  />
                  {view.status === 'MATCHED' ? (
                    <div className="grid gap-3 sm:gap-5 lg:flex-1 lg:grid-cols-[minmax(0,1fr)_minmax(20rem,23rem)] lg:grid-rows-[minmax(0,1fr)]">
                      {wide ? (
                        <aside className="flex min-w-0 flex-col gap-4 lg:col-start-2 lg:row-start-1 lg:-m-3 lg:h-0 lg:min-h-[calc(100%+1.5rem)] lg:overflow-y-auto lg:p-3 lg:short:gap-2.5">
                          <HelpCalls
                            // Always here: takes the free height (nothing jumps) and lists as
                            // many calls as it holds. The minimum keeps the next call plus one
                            // more row visible on short windows.
                            className="lg:min-h-60 lg:flex-1 lg:basis-0 lg:short:min-h-56"
                            calls={calls}
                            serverNow={serverNow}
                            busyGroup={busyHelpGroup}
                            offline={offline}
                            onResolve={resolveHelp}
                            onJump={jumpToGroup}
                            enabled={view.helpCallEnabled}
                            onToggle={toggleHelpCall}
                            toggleBusy={busy === 'host.set_help_call'}
                            footer={
                              view.helperSquadEnabled ? (
                                <SquadStatus inset groups={view.groups} serverNow={serverNow} />
                              ) : null
                            }
                          />
                          <TimerControl
                            layout="panel"
                            view={view}
                            clockOffset={clockOffset}
                            busy={busy}
                            offline={offline}
                            {...timerActions}
                          />
                        </aside>
                      ) : (
                        // Phones: calm single-line idle bar so groups stay above the fold;
                        // expands to a stable scrollable height when calls are active.
                        // Nothing is sticky above it on phones: a little air is enough.
                        <div id={CALLS_ID} className="flex scroll-mt-3 flex-col gap-3">
                          <HelpCalls
                            compact
                            calls={calls}
                            serverNow={serverNow}
                            busyGroup={busyHelpGroup}
                            offline={offline}
                            onResolve={resolveHelp}
                            onJump={jumpToGroup}
                            enabled={view.helpCallEnabled}
                            onToggle={toggleHelpCall}
                            toggleBusy={busy === 'host.set_help_call'}
                          />
                          {view.helperSquadEnabled ? (
                            <SquadStatus groups={view.groups} serverNow={serverNow} />
                          ) : null}
                        </div>
                      )}
                      {view.groups.length > 0 ? (
                        <GroupsGrid
                          className="lg:col-start-1 lg:row-start-1 lg:h-0 lg:min-h-full"
                          view={view}
                          onOpenChat={setChatGroupNo}
                          onToggleChat={toggleChat}
                          chatBusy={busy === 'host.set_chat'}
                          offline={offline}
                          onGroupSize={groupSize}
                          groupSizeBusy={busy === 'host.set_group_size'}
                          onToggleAvoidRepeat={toggleAvoidRepeat}
                          avoidRepeatBusy={busy === 'host.set_avoid_repeat'}
                          onToggleSquad={toggleSquad}
                          squadBusy={busy === 'host.set_helper_squad'}
                          serverNow={serverNow}
                        />
                      ) : null}
                      {/* Phones: the answers (looked at less while groups teach) come last.
                          Wide: one tap away in the class bar. */}
                      {!wide ? <StatsCompact view={view} /> : null}
                    </div>
                  ) : (
                    <LiveStats view={view} className="lg:min-h-[16rem] lg:flex-1 lg:basis-0" />
                  )}
                </div>
              ) : (
                <div className="print:hidden">
                  <ControlBar
                    view={view}
                    busy={busy}
                    offline={offline}
                    act={act}
                    onOpenPlan={openPlan}
                    locked={demo}
                  />
                </div>
              )}
              {view.status === 'ENDED' && view.summary ? (
                <SessionSummary
                  summary={view.summary}
                  roomCode={roomCode}
                  recheckEnabled={view.recheckEnabled}
                />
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
    <div className="flex flex-col gap-5" role="status" aria-label={commonCopy.loading}>
      <div className="h-36 animate-pulse rounded-xl bg-surface-2" />
      <div className="h-72 animate-pulse rounded-xl bg-surface-2" />
    </div>
  );
}
