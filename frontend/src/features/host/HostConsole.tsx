import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { ConnectionBanner } from '@/components/ConnectionBanner';
import { ChatMonitor } from './ChatMonitor';
import { QrModal } from '@/components/QrModal';
import { useFeedback, type ConfirmOptions } from '@/components/ui/feedback-context';
import { useRoomSocket } from '@/hooks/useRoomSocket';
import { inviteUrl } from '@/lib/config';
import { RequestError } from '@/lib/socket';
import { storage } from '@/lib/storage';
import type { HostAction, TeacherView } from '@/types/protocol';
import { ControlBar } from './ControlBar';
import { hostCopy } from './copy';
import { GroupsGrid } from './GroupsGrid';
import { HostHeader } from './HostHeader';
import { HostTerminal } from './HostPage';
import { LiveStats } from './LiveStats';
import { LobbyPanel } from './LobbyPanel';
import { ParticipantsModal } from './ParticipantsModal';
import { PrivacyContext } from './privacy-context';
import { SessionSummary } from './SessionSummary';

export type BusyKey = HostAction['type'] | `remove:${string}` | `chat_delete:${number}` | null;

export function HostConsole({ roomCode, hostToken }: { roomCode: string; hostToken: string }) {
  const navigate = useNavigate();
  const { toast, confirm } = useFeedback();
  const hello = useCallback(
    () => ({ type: 'hello', role: 'host', hostToken }) as const,
    [hostToken],
  );
  const { view, connection, terminal, request } = useRoomSocket<TeacherView>({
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
  const url = inviteUrl(roomCode);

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
      { confirm: { ...hostCopy.confirm.close, tone: 'danger' } },
    );
    if (!ok) setClosing(false);
  };

  // Our own close → back to the landing page with a toast instead of a terminal screen.
  useEffect(() => {
    if (terminal?.kind === 'closed' && closing) {
      storage.forgetHostToken(roomCode);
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

        <main className="safe-px mx-auto flex w-full max-w-[1600px] flex-col gap-5 pt-5 lg:px-8">
          {!view ? (
            <ConsoleSkeleton />
          ) : (
            <>
              <ControlBar view={view} busy={busy} offline={offline} act={act} />
              {view.status === 'WAITING' ? (
                <LobbyPanel
                  view={view}
                  url={url}
                  onShowQr={() => setQrOpen(true)}
                  onShowParticipants={() => setParticipantsOpen(true)}
                  onToggleChat={toggleChat}
                  chatBusy={busy === 'host.set_chat'}
                  offline={offline}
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
                />
              ) : null}
              {view.status === 'ENDED' && view.summary ? (
                <SessionSummary summary={view.summary} />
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
