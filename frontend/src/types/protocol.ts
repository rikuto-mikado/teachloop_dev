/**
 * Wire protocol shared with the backend.
 * Keep in 1:1 sync with backend/classroom/protocol.py (CLAUDE.md §7.4).
 */

export const MAX_PARTICIPANTS = 50;
export const NAME_MAX_LEN = 20;
export const TITLE_MAX_LEN = 40;
export const CHAT_MAX_LEN = 200;
export const ROOM_CODE_LENGTH = 6;

export type Status = 'WAITING' | 'ANSWERING' | 'MATCHED' | 'ENDED';
export type Choice = 'ok' | 'unsure' | 'help';
export const CHOICES: readonly Choice[] = ['ok', 'unsure', 'help'];
export type Role = 'teach' | 'learn' | 'share';
export type GroupType = 'teach_pair' | 'share' | 'all_help';
export type ClientRole = 'host' | 'student';

export type ErrorCode =
  | 'ROOM_NOT_FOUND'
  | 'ROOM_LOCKED'
  | 'ROOM_FULL'
  | 'ROOM_LIMIT_REACHED'
  | 'UNAUTHORIZED'
  | 'INVALID_STATE'
  | 'INVALID_INPUT'
  | 'NO_ANSWERS'
  | 'RATE_LIMITED'
  | 'REMOVED'
  | 'INTERNAL';

/** Application close codes sent by the backend. */
export const CloseCode = {
  BAD_REQUEST: 4400,
  UNAUTHORIZED: 4401,
  REJECTED: 4403,
  NOT_FOUND: 4404,
  HELLO_TIMEOUT: 4408,
  GONE: 4410,
  /** Not terminal: the client reconnects with backoff. */
  RATE_LIMITED: 4429,
} as const;

// ---------------------------------------------------------------- views

export interface ChatMessageView {
  id: number;
  name: string;
  /** Empty when deleted. */
  text: string;
  /** Epoch milliseconds (server clock). */
  at: number;
  fromTeacher: boolean;
  /** Always false in teacher views. */
  mine: boolean;
  deleted: boolean;
}

export interface Partner {
  name: string;
  role: Role;
}

export interface MatchInfo {
  groupNo: number;
  groupType: GroupType;
  myRole: Role;
  done: boolean;
  partners: Partner[];
  /** Group chat; null when chat is off or the student has no partner. */
  chat: ChatMessageView[] | null;
}

export interface StudentView {
  roomCode: string;
  round: number;
  status: Status;
  title: string;
  isLocked: boolean;
  chatEnabled: boolean;
  isRegistered: boolean;
  myName: string;
  totalJoined: number;
  totalAnswered: number;
  myAnswer: Choice | null;
  matchInfo: MatchInfo | null;
}

export interface ParticipantView {
  id: string;
  name: string;
  online: boolean;
}

export interface GroupMemberView {
  name: string;
  role: Role;
}

export interface GroupView {
  groupNo: number;
  groupType: GroupType;
  done: boolean;
  members: GroupMemberView[];
  messageCount: number;
}

export interface RoundSummary {
  round: number;
  title: string;
  answered: number;
  ok: number;
  unsure: number;
  help: number;
  groupCount: number;
  doneCount: number;
}

export interface SessionSummary {
  totalJoined: number;
  roundCount: number;
  rounds: RoundSummary[];
}

export interface WatchedChat {
  groupNo: number;
  messages: ChatMessageView[];
}

export interface TeacherView {
  roomCode: string;
  round: number;
  status: Status;
  title: string;
  isLocked: boolean;
  chatEnabled: boolean;
  participantCount: number;
  maxParticipants: number;
  participants: ParticipantView[];
  totalJoined: number;
  totalAnswered: number;
  okNames: string[];
  unsureNames: string[];
  helpNames: string[];
  unansweredNames: string[];
  groups: GroupView[];
  doneGroups: number;
  summary: SessionSummary | null;
  /** The one group chat this host connection watches (host.watch_chat), if any. */
  watchedChat: WatchedChat | null;
}

// ---------------------------------------------------------------- REST

export interface CreateRoomResponse {
  roomCode: string;
  hostToken: string;
}

export interface RoomLookupResponse {
  exists: boolean;
  isLocked: boolean;
  participantCount: number;
  maxParticipants: number;
  status: Status;
  isRegistered?: boolean;
}

export interface ErrorResponse {
  error: { code: ErrorCode; message: string };
}

// ---------------------------------------------------------------- WebSocket

export type HelloMessage =
  | { type: 'hello'; role: 'host'; hostToken: string }
  | { type: 'hello'; role: 'student'; studentId: string; name: string };

export type HostAction =
  | { type: 'host.start'; title?: string }
  | { type: 'host.match' }
  | { type: 'host.next_round'; title?: string }
  | { type: 'host.end' }
  | { type: 'host.reset' }
  | { type: 'host.set_lock'; locked: boolean }
  | { type: 'host.remove_participant'; participantId: string }
  | { type: 'host.close_room' }
  | { type: 'host.set_chat'; enabled: boolean }
  | { type: 'host.watch_chat'; groupNo: number | null }
  | { type: 'host.chat_send'; groupNo: number; text: string }
  | { type: 'host.chat_delete'; groupNo: number; messageId: number };

export type StudentAction =
  | { type: 'student.answer'; choice: Choice }
  | { type: 'student.group_done' }
  | { type: 'student.rename'; name: string }
  | { type: 'student.chat_send'; text: string };

export type ClientAction = HostAction | StudentAction;

export type ServerMessage<V> =
  | { type: 'welcome'; role: ClientRole; roomCode: string; serverTime: number }
  | { type: 'state'; rev: number; view: V }
  | { type: 'ack'; reqId: string }
  | { type: 'error'; reqId?: string; code: ErrorCode; message: string }
  | { type: 'room_closed' }
  | { type: 'removed' }
  | { type: 'pong' };
