import { useMemo } from 'react';
import { useNavigate, useParams } from 'react-router';
import { MessageScreen } from '@/components/MessageScreen';
import { Button } from '@/components/ui/Button';
import { NotFoundPage } from '@/features/landing/NotFoundPage';
import { isRoomCode } from '@/lib/roomCode';
import { storage } from '@/lib/storage';
import { hostCopy } from './copy';
import { HostConsole } from './HostConsole';

/** `/host/:roomCode` — requires this device's host token for the room. */
export function HostPage() {
  const { roomCode } = useParams();
  const token = useMemo(
    () => (isRoomCode(roomCode) ? storage.hostToken(roomCode) : null),
    [roomCode],
  );

  if (!isRoomCode(roomCode)) return <NotFoundPage />;
  if (!token) return <HostTerminal kind="unauthorized" />;
  return <HostConsole key={roomCode} roomCode={roomCode} hostToken={token} />;
}

export function HostTerminal({ kind }: { kind: 'unauthorized' | 'not_found' | 'closed' }) {
  const navigate = useNavigate();
  const t = hostCopy.terminal;
  const home = (
    <Button variant="ghost" onClick={() => void navigate('/')}>
      {t.home}
    </Button>
  );
  if (kind === 'unauthorized') {
    return (
      <MessageScreen
        icon="lock"
        tone="neutral"
        title={t.notHostTitle}
        body={t.notHostBody}
        actions={
          <>
            <Button size="lg" onClick={() => void navigate('/join')}>
              {hostCopy.misc.joinAsStudent}
            </Button>
            {home}
          </>
        }
      />
    );
  }
  return (
    <MessageScreen
      icon={kind === 'closed' ? 'wave' : 'search'}
      tone={kind === 'closed' ? 'ok' : 'neutral'}
      title={kind === 'closed' ? t.closedTitle : t.notFoundTitle}
      body={kind === 'closed' ? t.closedBody : t.notFoundBody}
      actions={
        <>
          <Button size="lg" onClick={() => void navigate('/')}>
            {t.createNew}
          </Button>
          {home}
        </>
      }
    />
  );
}
