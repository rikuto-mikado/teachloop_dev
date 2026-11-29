import { useCallback, useEffect, useRef, useState } from 'react';
import { WS_BASE_URL } from '@/lib/config';
import { RoomSocket, type ConnectionState, type TerminalReason } from '@/lib/socket';
import type { ClientAction, ErrorCode, HelloMessage } from '@/types/protocol';

export interface RoomSocketHandle<V> {
  view: V | null;
  connection: ConnectionState;
  terminal: TerminalReason | null;
  request: (action: ClientAction) => Promise<void>;
  /** serverTime − Date.now(), measured at the last `welcome` (0 until then). */
  clockOffset: number;
}

interface Options {
  roomCode: string;
  /** Called on every (re)connect, so it always sees the latest identity. */
  hello: () => HelloMessage;
  enabled?: boolean;
  onUnsolicitedError?: (code: ErrorCode, message: string) => void;
}

export function useRoomSocket<V>({
  roomCode,
  hello,
  enabled = true,
  onUnsolicitedError,
}: Options): RoomSocketHandle<V> {
  const [view, setView] = useState<V | null>(null);
  const [connection, setConnection] = useState<ConnectionState>('connecting');
  const [terminal, setTerminal] = useState<TerminalReason | null>(null);
  const [clockOffset, setClockOffset] = useState(0);
  const socketRef = useRef<RoomSocket<V> | null>(null);
  const helloRef = useRef(hello);
  const errorRef = useRef(onUnsolicitedError);

  useEffect(() => {
    helloRef.current = hello;
    errorRef.current = onUnsolicitedError;
  });

  useEffect(() => {
    if (!enabled) return;
    const socket = new RoomSocket<V>({
      url: `${WS_BASE_URL}/ws/rooms/${roomCode}/`,
      hello: () => helloRef.current(),
      onState: (next) => {
        setView(next);
      },
      onConnection: setConnection,
      onTerminal: setTerminal,
      onWelcome: (serverTime) => {
        if (serverTime > 0) setClockOffset(serverTime - Date.now());
      },
      onUnsolicitedError: (code, message) => errorRef.current?.(code, message),
    });
    socketRef.current = socket;
    socket.start();
    return () => {
      socket.stop();
      socketRef.current = null;
    };
  }, [roomCode, enabled]);

  const request = useCallback((action: ClientAction): Promise<void> => {
    const socket = socketRef.current;
    if (!socket) return Promise.reject(new Error('not connected'));
    return socket.request(action);
  }, []);

  return { view, connection, terminal, request, clockOffset };
}
