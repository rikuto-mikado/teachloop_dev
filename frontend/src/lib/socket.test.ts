import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { backoffDelay, parseServerMessage, RoomSocket, type TerminalReason } from './socket';

class FakeSocket {
  static instances: FakeSocket[] = [];
  sent: unknown[] = [];
  onopen: (() => void) | null = null;
  onmessage: ((e: { data: string }) => void) | null = null;
  onclose: ((e: { code: number }) => void) | null = null;
  onerror: (() => void) | null = null;
  constructor(public url: string) {
    FakeSocket.instances.push(this);
  }
  send(data: string) {
    this.sent.push(JSON.parse(data));
  }
  close() {
    /* noop */
  }
  open() {
    this.onopen?.();
  }
  receive(msg: object) {
    this.onmessage?.({ data: JSON.stringify(msg) });
  }
  drop(code = 1006) {
    this.onclose?.({ code });
  }
}

const latest = () => {
  const s = FakeSocket.instances[FakeSocket.instances.length - 1];
  if (!s) throw new Error('no socket');
  return s;
};

function setup() {
  const states: unknown[] = [];
  const terminals: TerminalReason[] = [];
  const socket = new RoomSocket<{ n: number }>({
    url: 'ws://test/ws/rooms/123456/',
    hello: () => ({ type: 'hello', role: 'host', hostToken: 'tok' }),
    onState: (v) => states.push(v),
    onConnection: () => undefined,
    onTerminal: (r) => terminals.push(r),
    createSocket: (url) => new FakeSocket(url) as unknown as WebSocket,
    random: () => 0.5,
  });
  socket.start();
  vi.advanceTimersByTime(0);
  return { socket, states, terminals };
}

beforeEach(() => {
  FakeSocket.instances = [];
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

describe('RoomSocket', () => {
  it('sends hello first and ignores stale state', () => {
    const { socket, states } = setup();
    const ws = latest();
    ws.open();
    expect(ws.sent[0]).toEqual({ type: 'hello', role: 'host', hostToken: 'tok' });
    ws.receive({ type: 'welcome', role: 'host', roomCode: '123456', serverTime: 0 });
    ws.receive({ type: 'state', rev: 5, view: { n: 5 } });
    ws.receive({ type: 'state', rev: 4, view: { n: 4 } });
    ws.receive({ type: 'state', rev: 6, view: { n: 6 } });
    expect(states).toEqual([{ n: 5 }, { n: 6 }]);
    expect(socket.connection).toBe('open');
    socket.stop();
  });

  it('resolves requests on ack and rejects on error', async () => {
    const { socket } = setup();
    const ws = latest();
    ws.open();
    ws.receive({ type: 'welcome', role: 'host', roomCode: '123456', serverTime: 0 });
    const ok = socket.request({ type: 'host.end' });
    const sent = ws.sent[1] as { reqId: string };
    ws.receive({ type: 'ack', reqId: sent.reqId });
    await expect(ok).resolves.toBeUndefined();

    const bad = socket.request({ type: 'host.match' });
    const sent2 = ws.sent[2] as { reqId: string };
    ws.receive({
      type: 'error',
      reqId: sent2.reqId,
      code: 'NO_ANSWERS',
      message: 'まだ回答した生徒がいません。',
    });
    await expect(bad).rejects.toMatchObject({ code: 'NO_ANSWERS' });
    socket.stop();
  });

  it('rejects requests while offline', async () => {
    const { socket } = setup();
    await expect(socket.request({ type: 'host.end' })).rejects.toMatchObject({ code: 'OFFLINE' });
    socket.stop();
  });

  it('reconnects with backoff after an unexpected drop and re-sends hello', () => {
    const { socket } = setup();
    const first = latest();
    first.open();
    first.receive({ type: 'welcome', role: 'host', roomCode: '123456', serverTime: 0 });
    first.drop();
    expect(socket.connection).toBe('reconnecting');
    vi.advanceTimersByTime(backoffDelay(0, () => 0.5));
    const second = latest();
    expect(second).not.toBe(first);
    second.open();
    expect(second.sent[0]).toMatchObject({ type: 'hello' });
    socket.stop();
  });

  it('stops for good on terminal outcomes', () => {
    const { socket, terminals } = setup();
    const ws = latest();
    ws.open();
    ws.receive({ type: 'error', code: 'ROOM_NOT_FOUND', message: 'x' });
    ws.drop(4404);
    expect(terminals).toEqual([{ kind: 'not_found' }]);
    vi.advanceTimersByTime(60_000);
    expect(FakeSocket.instances).toHaveLength(1);
    expect(socket.connection).toBe('terminal');
  });

  it('reports a rejected hello (locked room) as terminal with the server message', () => {
    const { terminals } = setup();
    const ws = latest();
    ws.open();
    ws.receive({ type: 'error', code: 'ROOM_LOCKED', message: '締め切り' });
    ws.drop(4403);
    expect(terminals).toEqual([{ kind: 'rejected', code: 'ROOM_LOCKED', message: '締め切り' }]);
  });

  it('retries a rate-limited hello instead of giving up', () => {
    const { socket, terminals } = setup();
    const ws = latest();
    ws.open();
    ws.receive({ type: 'error', code: 'RATE_LIMITED', message: 'x' });
    ws.drop(4429);
    expect(terminals).toEqual([]);
    expect(socket.connection).toBe('reconnecting');
    vi.advanceTimersByTime(backoffDelay(0, () => 0.5));
    expect(latest()).not.toBe(ws);
    socket.stop();
  });

  it('handles room_closed and removed notices', () => {
    const { terminals } = setup();
    const ws = latest();
    ws.open();
    ws.receive({ type: 'welcome', role: 'student', roomCode: '123456', serverTime: 0 });
    ws.receive({ type: 'removed' });
    expect(terminals).toEqual([{ kind: 'removed' }]);
  });
});

describe('parseServerMessage', () => {
  it('drops malformed and unknown frames', () => {
    expect(parseServerMessage('not json')).toBeNull();
    expect(parseServerMessage(JSON.stringify({ type: 'state', rev: 'x', view: {} }))).toBeNull();
    expect(parseServerMessage(JSON.stringify({ type: 'pong' }))).toEqual({ type: 'pong' });
  });

  it('caps backoff at 10 s', () => {
    expect(backoffDelay(0, () => 1)).toBe(500);
    expect(backoffDelay(20, () => 1)).toBe(10_000);
    expect(backoffDelay(20, () => 0)).toBe(5_000);
  });
});
