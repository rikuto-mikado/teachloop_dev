import {
  CloseCode,
  type ClientAction,
  type ErrorCode,
  type HelloMessage,
  type ServerMessage,
} from '@/types/protocol';

/**
 * WebSocket manager (CLAUDE.md §7.5):
 * - sends `hello` first on every (re)connect,
 * - reconnects with jittered exponential backoff (0.5 s → 10 s),
 * - heartbeats every 25 s and treats a missing pong as a dead connection,
 * - reconnects immediately when the tab becomes visible or the device comes online,
 * - ignores `state` messages older than the newest one it has,
 * - stops for good on terminal outcomes (room gone, removed, rejected).
 */

export type ConnectionState = 'connecting' | 'open' | 'reconnecting' | 'terminal';

export type TerminalReason =
  | { kind: 'not_found' }
  | { kind: 'unauthorized' }
  | { kind: 'closed' }
  | { kind: 'removed' }
  | { kind: 'rejected'; code: ErrorCode; message: string };

export class RequestError extends Error {
  readonly code: ErrorCode | 'OFFLINE' | 'TIMEOUT';

  constructor(code: ErrorCode | 'OFFLINE' | 'TIMEOUT', message: string) {
    super(message);
    this.name = 'RequestError';
    this.code = code;
  }
}

export const OFFLINE_MESSAGE =
  '通信が切れています。再接続するまで少し待ってから、もう一度お試しください。';
const TIMEOUT_MESSAGE = '応答がありませんでした。もう一度お試しください。';

export interface RoomSocketOptions<V> {
  url: string;
  hello: () => HelloMessage;
  onState: (view: V, rev: number) => void;
  onConnection: (state: ConnectionState) => void;
  onTerminal: (reason: TerminalReason) => void;
  /** Errors not tied to a request (e.g. rate limiting). */
  onUnsolicitedError?: (code: ErrorCode, message: string) => void;
  /** The server's clock at `welcome` (epoch ms), for countdowns that must agree across devices. */
  onWelcome?: (serverTime: number) => void;
  /** Injection points for tests. */
  createSocket?: (url: string) => WebSocket;
  random?: () => number;
}

interface Pending {
  resolve: () => void;
  reject: (error: RequestError) => void;
  timer: ReturnType<typeof setTimeout>;
}

const PING_INTERVAL_MS = 25_000;
const PONG_TIMEOUT_MS = 10_000;
const REQUEST_TIMEOUT_MS = 12_000;
const BACKOFF_MIN_MS = 500;
const BACKOFF_MAX_MS = 10_000;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Narrow an incoming frame to a known server message; unknown types → null. */
export function parseServerMessage(raw: unknown): ServerMessage<unknown> | null {
  if (typeof raw !== 'string') return null;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!isRecord(data) || typeof data.type !== 'string') return null;
  switch (data.type) {
    case 'state':
      return typeof data.rev === 'number' && isRecord(data.view)
        ? { type: 'state', rev: data.rev, view: data.view }
        : null;
    case 'ack':
      return typeof data.reqId === 'string' ? { type: 'ack', reqId: data.reqId } : null;
    case 'error':
      return typeof data.code === 'string' && typeof data.message === 'string'
        ? {
            type: 'error',
            code: data.code as ErrorCode,
            message: data.message,
            ...(typeof data.reqId === 'string' ? { reqId: data.reqId } : {}),
          }
        : null;
    case 'welcome':
      return data.role === 'host' || data.role === 'student'
        ? {
            type: 'welcome',
            role: data.role,
            roomCode: typeof data.roomCode === 'string' ? data.roomCode : '',
            serverTime: typeof data.serverTime === 'number' ? data.serverTime : 0,
          }
        : null;
    case 'room_closed':
    case 'removed':
    case 'pong':
      return { type: data.type };
    default:
      if (import.meta.env.DEV) console.warn('[socket] unknown message type', data.type);
      return null;
  }
}

export function backoffDelay(attempt: number, random: () => number = Math.random): number {
  const base = Math.min(BACKOFF_MAX_MS, BACKOFF_MIN_MS * 2 ** attempt);
  // Full jitter on the upper half: spreads 50 reconnecting phones apart.
  return Math.round(base / 2 + random() * (base / 2));
}

export class RoomSocket<V> {
  private readonly opts: RoomSocketOptions<V>;
  private ws: WebSocket | null = null;
  private state: ConnectionState = 'connecting';
  private welcomed = false;
  private stopped = false;
  private attempt = 0;
  private rev = -1;
  private reqSeq = 0;
  private readonly pending = new Map<string, Pending>();
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private pingTimer: ReturnType<typeof setInterval> | null = null;
  private pongTimer: ReturnType<typeof setTimeout> | null = null;
  private helloError: { code: ErrorCode; message: string } | null = null;

  constructor(opts: RoomSocketOptions<V>) {
    this.opts = opts;
  }

  start(): void {
    this.stopped = false;
    window.addEventListener('online', this.handleWake);
    document.addEventListener('visibilitychange', this.handleVisibility);
    // Connect on the next tick: a mount/unmount in the same tick (React StrictMode)
    // then never opens a throwaway socket that would flicker presence on the server.
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.connect();
    }, 0);
  }

  stop(): void {
    this.stopped = true;
    window.removeEventListener('online', this.handleWake);
    document.removeEventListener('visibilitychange', this.handleVisibility);
    this.clearTimers();
    this.rejectAll(new RequestError('OFFLINE', OFFLINE_MESSAGE));
    const ws = this.ws;
    this.ws = null;
    if (ws) {
      ws.onopen = ws.onmessage = ws.onclose = ws.onerror = null;
      try {
        ws.close(1000);
      } catch {
        /* already closed */
      }
    }
  }

  get connection(): ConnectionState {
    return this.state;
  }

  /** Send an action; resolves on `ack`, rejects with a RequestError on `error`/timeout. */
  request(action: ClientAction): Promise<void> {
    if (!this.ws || this.state !== 'open') {
      return Promise.reject(new RequestError('OFFLINE', OFFLINE_MESSAGE));
    }
    this.reqSeq += 1;
    const reqId = `r${this.reqSeq.toString(36)}`;
    const ws = this.ws;
    return new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(reqId);
        reject(new RequestError('TIMEOUT', TIMEOUT_MESSAGE));
      }, REQUEST_TIMEOUT_MS);
      this.pending.set(reqId, { resolve, reject, timer });
      ws.send(JSON.stringify({ ...action, reqId }));
    });
  }

  // ------------------------------------------------------------------ internals

  private setState(next: ConnectionState): void {
    if (this.state === next) return;
    this.state = next;
    this.opts.onConnection(next);
  }

  private connect(): void {
    if (this.stopped) return;
    this.welcomed = false;
    this.helloError = null;
    let ws: WebSocket;
    try {
      ws = this.opts.createSocket
        ? this.opts.createSocket(this.opts.url)
        : new WebSocket(this.opts.url);
    } catch {
      this.scheduleReconnect();
      return;
    }
    this.ws = ws;
    ws.onopen = () => {
      ws.send(JSON.stringify(this.opts.hello()));
    };
    ws.onmessage = (event: MessageEvent) => {
      this.handleMessage(event.data);
    };
    ws.onclose = (event: CloseEvent) => {
      this.handleClose(ws, event.code);
    };
    ws.onerror = () => {
      /* onclose follows and decides what to do */
    };
  }

  private handleMessage(raw: unknown): void {
    const msg = parseServerMessage(raw);
    if (!msg) return;
    switch (msg.type) {
      case 'welcome':
        this.opts.onWelcome?.(msg.serverTime);
        this.welcomed = true;
        this.attempt = 0;
        this.rev = -1; // the server may have been restarted; accept its numbering
        this.setState('open');
        this.startHeartbeat();
        break;
      case 'state':
        if (msg.rev < this.rev) return;
        this.rev = msg.rev;
        this.opts.onState(msg.view as V, msg.rev);
        break;
      case 'ack': {
        const pending = this.pending.get(msg.reqId);
        if (pending) {
          clearTimeout(pending.timer);
          this.pending.delete(msg.reqId);
          pending.resolve();
        }
        break;
      }
      case 'error': {
        if (!this.welcomed) {
          this.helloError = { code: msg.code, message: msg.message };
          return;
        }
        const pending = msg.reqId ? this.pending.get(msg.reqId) : undefined;
        if (pending && msg.reqId) {
          clearTimeout(pending.timer);
          this.pending.delete(msg.reqId);
          pending.reject(new RequestError(msg.code, msg.message));
        } else {
          this.opts.onUnsolicitedError?.(msg.code, msg.message);
        }
        break;
      }
      case 'room_closed':
        this.terminate({ kind: 'closed' });
        break;
      case 'removed':
        this.terminate({ kind: 'removed' });
        break;
      case 'pong':
        if (this.pongTimer) {
          clearTimeout(this.pongTimer);
          this.pongTimer = null;
        }
        break;
    }
  }

  private handleClose(ws: WebSocket, code: number): void {
    if (ws !== this.ws) return;
    this.ws = null;
    this.stopHeartbeat();
    this.rejectAll(new RequestError('OFFLINE', OFFLINE_MESSAGE));
    if (this.stopped || this.state === 'terminal') return;

    const err = this.helloError;
    if (code === CloseCode.NOT_FOUND || err?.code === 'ROOM_NOT_FOUND') {
      this.terminate({ kind: 'not_found' });
      return;
    }
    if (code === CloseCode.UNAUTHORIZED || err?.code === 'UNAUTHORIZED') {
      this.terminate({ kind: 'unauthorized' });
      return;
    }
    if (code === CloseCode.GONE) {
      this.terminate({ kind: 'closed' });
      return;
    }
    if ((code === CloseCode.REJECTED || code === CloseCode.BAD_REQUEST) && err) {
      this.terminate({ kind: 'rejected', code: err.code, message: err.message });
      return;
    }
    this.scheduleReconnect();
  }

  private terminate(reason: TerminalReason): void {
    if (this.state === 'terminal') return;
    this.setState('terminal');
    this.stop();
    this.opts.onTerminal(reason);
  }

  private scheduleReconnect(): void {
    if (this.stopped) return;
    this.setState('reconnecting');
    const delay = backoffDelay(this.attempt, this.opts.random);
    this.attempt = Math.min(this.attempt + 1, 10);
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.connect();
    }, delay);
  }

  private reconnectNow(): void {
    if (this.stopped || this.state === 'terminal') return;
    if (this.ws && this.state === 'open') {
      this.ping(); // verify the connection is really alive after sleep
      return;
    }
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
      this.attempt = 0;
      this.connect();
    }
  }

  private readonly handleWake = (): void => {
    this.reconnectNow();
  };

  private readonly handleVisibility = (): void => {
    if (document.visibilityState === 'visible') this.reconnectNow();
  };

  private startHeartbeat(): void {
    this.stopHeartbeat();
    this.pingTimer = setInterval(() => {
      this.ping();
    }, PING_INTERVAL_MS);
  }

  private ping(): void {
    const ws = this.ws;
    if (!ws || this.pongTimer) return;
    try {
      ws.send(JSON.stringify({ type: 'ping' }));
    } catch {
      return;
    }
    this.pongTimer = setTimeout(() => {
      this.pongTimer = null;
      // No pong: the socket is a zombie (common after a phone sleeps). Drop it.
      if (this.ws === ws) {
        try {
          ws.close(4000);
        } catch {
          /* ignore */
        }
        this.handleClose(ws, 1006);
      }
    }, PONG_TIMEOUT_MS);
  }

  private stopHeartbeat(): void {
    if (this.pingTimer) clearInterval(this.pingTimer);
    if (this.pongTimer) clearTimeout(this.pongTimer);
    this.pingTimer = null;
    this.pongTimer = null;
  }

  private clearTimers(): void {
    this.stopHeartbeat();
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    this.reconnectTimer = null;
  }

  private rejectAll(error: RequestError): void {
    for (const pending of this.pending.values()) {
      clearTimeout(pending.timer);
      pending.reject(error);
    }
    this.pending.clear();
  }
}
