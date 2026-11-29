import { UserMinus } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { cn } from '@/lib/cn';
import type { ParticipantView, TeacherView } from '@/types/protocol';
import { hostCopy } from './copy';
import type { BusyKey } from './HostConsole';
import { PrivateName } from './privacy';

export function ParticipantsModal({
  open,
  onClose,
  view,
  busy,
  onRemove,
}: {
  open: boolean;
  onClose: () => void;
  view: TeacherView | null;
  busy: BusyKey;
  onRemove: (participant: ParticipantView) => void;
}) {
  const c = hostCopy.participantsModal;
  const participants = view?.participants ?? [];
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={c.title}
      description={view ? c.description(view.participantCount, view.maxParticipants) : undefined}
      size="md"
    >
      {participants.length === 0 ? (
        <p className="py-6 text-center text-faint">{c.empty}</p>
      ) : (
        <ul className="-mx-2 divide-y divide-line">
          {participants.map((p) => (
            <li key={p.id} className="flex items-center gap-3 px-2 py-2.5">
              <span
                className={cn('size-2.5 shrink-0 rounded-full', p.online ? 'bg-ok' : 'bg-none')}
                aria-hidden="true"
              />
              <span className="min-w-0 flex-1">
                <PrivateName className="block truncate font-bold text-ink">{p.name}</PrivateName>
                <span className="text-xs text-muted">{p.online ? c.online : c.offline}</span>
              </span>
              <Button
                size="sm"
                variant="ghost"
                className="text-danger hover:bg-danger-soft hover:text-danger"
                icon={<UserMinus className="size-4" aria-hidden="true" />}
                loading={busy === `remove:${p.id}`}
                disabled={busy !== null}
                onClick={() => onRemove(p)}
              >
                {c.remove}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
}
