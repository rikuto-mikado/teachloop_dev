import { MessageCircle } from 'lucide-react';
import { AnimatePresence, m } from 'motion/react';
import { Button } from '@/components/ui/Button';
import { Card, SectionTitle } from '@/components/ui/Card';
import { Switch } from '@/components/ui/Switch';
import { cn } from '@/lib/cn';
import type { TeacherView } from '@/types/protocol';
import { hostCopy } from './copy';
import { formatRoomCode } from './logic';
import { PrivateName } from './privacy';

export function LobbyPanel({
  view,
  url,
  onShowQr,
  onShowParticipants,
  onToggleChat,
  chatBusy,
  offline,
}: {
  view: TeacherView;
  url: string;
  onShowQr: () => void;
  onShowParticipants: () => void;
  onToggleChat: (enabled: boolean) => void;
  chatBusy: boolean;
  offline: boolean;
}) {
  const c = hostCopy.lobby;
  const host = new URL(url).host;
  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
      <Card className="p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <SectionTitle>{c.title}</SectionTitle>
          {view.participants.length > 0 ? (
            <Button size="sm" variant="ghost" onClick={onShowParticipants}>
              管理
            </Button>
          ) : null}
        </div>
        <p className="mt-2 flex items-baseline gap-2">
          <span className="tnum text-5xl font-extrabold text-brand" aria-live="polite">
            {view.totalJoined}
          </span>
          <span className="font-bold text-ink-2">{c.countSuffix}</span>
        </p>

        {view.participants.length === 0 ? (
          <div className="mt-5 flex flex-col items-center gap-4 rounded-lg border-2 border-dashed border-line px-6 py-10 text-center">
            <p className="font-bold text-muted">{c.empty}</p>
            <Button onClick={onShowQr}>{hostCopy.showQr}</Button>
          </div>
        ) : (
          <ul className="mt-5 flex flex-wrap gap-2" aria-label="入室している生徒">
            <AnimatePresence initial={false}>
              {view.participants.map((p) => (
                <m.li
                  key={p.id}
                  initial={{ opacity: 0, scale: 0.85, y: 6 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.85 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 32 }}
                  className={cn(
                    'inline-flex items-center gap-2 rounded-full py-2 pr-4 pl-3 text-[15px] font-bold ring-1 ring-inset',
                    p.online
                      ? 'bg-surface text-ink shadow-soft ring-line'
                      : 'bg-surface-2 text-faint ring-line',
                  )}
                  title={p.online ? undefined : c.offline}
                >
                  <span
                    className={cn('size-2 shrink-0 rounded-full', p.online ? 'bg-ok' : 'bg-none')}
                    aria-label={p.online ? 'オンライン' : 'オフライン'}
                    role="img"
                  />
                  <PrivateName className="max-w-[14rem] truncate">{p.name}</PrivateName>
                </m.li>
              ))}
            </AnimatePresence>
          </ul>
        )}
        <p className="mt-5 text-sm text-muted">{c.hint}</p>
      </Card>

      <div className="flex flex-col gap-5">
        <Card className="flex flex-col items-center justify-center gap-3 p-6 text-center">
          <span className="text-sm font-bold text-muted">{c.howToJoin}</span>
          <span className="tnum text-6xl font-extrabold tracking-[0.06em] text-ink">
            {formatRoomCode(view.roomCode)}
          </span>
          <ol className="mt-1 space-y-1 text-left text-sm text-ink-2">
            {c.howToJoinSteps(host).map((step, i) => (
              <li key={step} className="flex gap-2">
                <span className="tnum grid size-5 shrink-0 place-items-center rounded-full bg-brand-soft text-xs font-bold text-brand-ink">
                  {i + 1}
                </span>
                <span className="break-all">{step}</span>
              </li>
            ))}
          </ol>
          <Button className="mt-2" variant="secondary" onClick={onShowQr}>
            {hostCopy.showQr}
          </Button>
        </Card>

        <Card className="p-5 sm:p-6">
          <SectionTitle className="text-base">{hostCopy.chat.settingsTitle}</SectionTitle>
          <Switch
            className="mt-4"
            checked={view.chatEnabled}
            onChange={onToggleChat}
            loading={chatBusy}
            disabled={offline}
            label={hostCopy.chat.label}
            description={hostCopy.chat.description}
            icon={
              <span className="grid size-9 place-items-center rounded-full bg-brand-soft text-brand-ink">
                <MessageCircle className="size-5" aria-hidden="true" />
              </span>
            }
          />
        </Card>
      </div>
    </div>
  );
}
