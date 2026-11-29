import type { CreateRoomResponse, ErrorCode, RoomLookupResponse } from '@/types/protocol';
import { API_BASE_URL } from './config';

export type ApiErrorCode = ErrorCode | 'NETWORK';

export class ApiError extends Error {
  readonly code: ApiErrorCode;
  readonly status: number;

  constructor(code: ApiErrorCode, message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
  }
}

const NETWORK_MESSAGE =
  'サーバーに接続できませんでした。通信環境を確認して、もう一度お試しください。';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers: { Accept: 'application/json' },
    });
  } catch {
    throw new ApiError('NETWORK', NETWORK_MESSAGE, 0);
  }

  let body: unknown = null;
  try {
    body = await response.json();
  } catch {
    /* non-JSON body */
  }

  if (!response.ok) {
    if (isRecord(body) && isRecord(body.error)) {
      const { code, message } = body.error;
      if (typeof code === 'string' && typeof message === 'string') {
        throw new ApiError(code as ErrorCode, message, response.status);
      }
    }
    throw new ApiError(
      'INTERNAL',
      'エラーが発生しました。もう一度お試しください。',
      response.status,
    );
  }
  return body as T;
}

export const api = {
  createRoom(): Promise<CreateRoomResponse> {
    return request<CreateRoomResponse>('/api/rooms/', { method: 'POST' });
  },
  lookupRoom(code: string, studentId?: string): Promise<RoomLookupResponse> {
    const query = studentId ? `?studentId=${encodeURIComponent(studentId)}` : '';
    return request<RoomLookupResponse>(`/api/rooms/${encodeURIComponent(code)}/${query}`);
  },
};
