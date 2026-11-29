import { useMemo } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router';
import { MessageScreen } from '@/components/MessageScreen';
import { Button } from '@/components/ui/Button';
import { isRoomCode } from '@/lib/roomCode';
import { storage } from '@/lib/storage';
import { NotFoundPage } from '@/features/landing/NotFoundPage';
import { StudentRoom } from './StudentRoom';
import { studentCopy } from './copy';

/** `/room/:roomCode` — resolves identity, then hands off to the live room. */
export function StudentPage() {
  const { roomCode } = useParams();
  const identity = useMemo(() => {
    if (!isRoomCode(roomCode)) return null;
    return { studentId: storage.studentId(), name: storage.joinedName(roomCode) };
  }, [roomCode]);

  if (!isRoomCode(roomCode) || !identity) return <NotFoundPage />;
  if (!identity.name) return <Navigate to={`/join?room=${roomCode}`} replace />;
  return (
    <StudentRoom
      key={roomCode}
      roomCode={roomCode}
      studentId={identity.studentId}
      initialName={identity.name}
    />
  );
}

export function StudentTerminal({
  kind,
  roomCode,
  message,
}: {
  kind: 'closed' | 'removed' | 'not_found' | 'rejected';
  roomCode: string;
  message?: string;
}) {
  const navigate = useNavigate();
  const t = studentCopy.terminal;
  const home = (
    <Button variant="ghost" onClick={() => void navigate('/')}>
      {t.home}
    </Button>
  );
  const otherRoom = (
    <Button size="lg" onClick={() => void navigate('/join')}>
      {t.otherRoom}
    </Button>
  );
  const rejoin = (
    <Button size="lg" onClick={() => void navigate(`/join?room=${roomCode}`)}>
      {t.rejoin}
    </Button>
  );

  switch (kind) {
    case 'closed':
      return (
        <MessageScreen
          icon="wave"
          tone="ok"
          title={t.closedTitle}
          body={t.closedBody}
          actions={
            <>
              {otherRoom}
              {home}
            </>
          }
        />
      );
    case 'removed':
      return (
        <MessageScreen
          icon="door"
          tone="neutral"
          title={t.removedTitle}
          body={t.removedBody}
          actions={
            <>
              {rejoin}
              {home}
            </>
          }
        />
      );
    case 'not_found':
      return (
        <MessageScreen
          icon="search"
          tone="neutral"
          title={t.notFoundTitle}
          body={t.notFoundBody}
          actions={
            <>
              {otherRoom}
              {home}
            </>
          }
        />
      );
    case 'rejected':
      return (
        <MessageScreen
          icon="stop"
          tone="danger"
          title={t.rejectedTitle}
          body={message}
          actions={
            <>
              {rejoin}
              {home}
            </>
          }
        />
      );
  }
}
