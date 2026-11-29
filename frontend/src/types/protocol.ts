/**
 * Wire protocol shared with the backend.
 * Keep in 1:1 sync with backend/classroom/protocol.py (CLAUDE.md §7.4).
 */

export const MAX_PARTICIPANTS = 50;
export const NAME_MAX_LEN = 20;
export const TITLE_MAX_LEN = 40;
export const CHAT_MAX_LEN = 200;
export const ROOM_CODE_LENGTH = 6;
/** Teacher-chosen group size; null = automatic (the prototype's pairs / trios). */
export const GROUP_SIZE_MIN = 3;
export const GROUP_SIZE_MAX = 6;
export const PLAN_MAX_ITEMS = 30;
export const TIMER_MIN_SECONDS = 30;
export const TIMER_MAX_SECONDS = 60 * 60;
export const TIMER_DEFAULT_SECONDS = 3 * 60;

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
  /** 先生をよぶ: when someone in this group called the teacher (epoch ms); null = no call. */
  helpCalledAt: number | null;
  /** Place in the teacher's queue (1 = the teacher comes here next); null = no call. */
  helpOrder: number | null;
}

export interface TimerView {
  /** Epoch ms on the server clock; the time is up once it has passed. */
  endsAt: number;
  /** Total length including extensions (for progress displays). */
  durationSec: number;
}

export interface TimerSettings {
  /** Start a timer automatically whenever groups are formed. */
  autoStart: boolean;
  seconds: number;
}

export interface PlanItem {
  id: string;
  title: string;
  /** The round it was asked in; null = not asked yet. */
  usedInRound: number | null;
}

/** One archived round, from one student's point of view (their own data only). */
export interface RecordRow {
  round: number;
  title: string;
  choice: Choice;
  groupNo: number | null;
  groupType: GroupType | null;
  role: Role | null;
  partners: string[];
  /** もう一回チェック after teaching; null = not answered. */
  recheck: Choice | null;
}

/** もう一回チェック for the last question, still open after the class ended. */
export interface FinalRecheck {
  title: string;
  /** The student's first answer to that question. */
  choice: Choice;
}

/** Teacher's view of the last question's もう一回チェック, still open after ENDED. */
export interface OpenRecheck {
  title: string;
  /** Students who were in a group on the last question. */
  asked: number;
  answered: number;
}

export interface StudentView {
  roomCode: string;
  round: number;
  status: Status;
  title: string;
  isLocked: boolean;
  chatEnabled: boolean;
  /** The teacher allows sound effects on students' devices. */
  soundEnabled: boolean;
  /** もう一回チェック is on for this room. */
  recheckEnabled: boolean;
  isRegistered: boolean;
  myName: string;
  totalJoined: number;
  totalAnswered: number;
  myAnswer: Choice | null;
  /** MATCHED: this round; ENDED: the last question (finalRecheck). */
  myRecheck: Choice | null;
  /** ENDED only: the last question's もう一回チェック can still be answered. */
  finalRecheck: FinalRecheck | null;
  matchInfo: MatchInfo | null;
  /** Only while MATCHED. */
  timer: TimerView | null;
  /** Only while ENDED: this student's own answers. */
  record: RecordRow[] | null;
}

export interface ParticipantView {
  id: string;
  name: string;
  online: boolean;
}

export interface GroupMemberView {
  name: string;
  role: Role;
  /** もう一回チェック answer; null = not (yet) answered. */
  recheck: Choice | null;
}

export interface GroupView {
  groupNo: number;
  groupType: GroupType;
  done: boolean;
  members: GroupMemberView[];
  messageCount: number;
  /** 先生をよぶ (epoch ms); null = no open call. */
  helpCalledAt: number | null;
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
  /**
   * もう一回チェック: how many answered it, how many of them had not chosen "ok" first,
   * and how many of those moved up (help → unsure/ok, unsure → ok).
   */
  rechecked: number;
  couldImprove: number;
  improved: number;
}

export interface StudentSummary {
  name: string;
  /** Aligned with SessionSummary.rounds. */
  choices: (Choice | null)[];
  /** もう一回チェック, aligned with SessionSummary.rounds. */
  rechecks: (Choice | null)[];
}

export interface SessionSummary {
  totalJoined: number;
  roundCount: number;
  rounds: RoundSummary[];
  students: StudentSummary[];
  /** The last question still collects もう一回チェック. */
  openRecheck: OpenRecheck | null;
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
  plan: PlanItem[];
  /** null = automatic (pairs / trios, the prototype's algorithm). */
  groupSize: number | null;
  /** Prefer partners students have not worked with yet this session. */
  avoidRepeat: boolean;
  recheckEnabled: boolean;
  soundEnabled: boolean;
  timerSettings: TimerSettings;
  timer: TimerView | null;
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
  | { type: 'host.start'; title?: string; planItemId?: string }
  | { type: 'host.match' }
  | { type: 'host.next_round'; title?: string; planItemId?: string }
  | { type: 'host.end' }
  | { type: 'host.reset' }
  | { type: 'host.set_lock'; locked: boolean }
  | { type: 'host.remove_participant'; participantId: string }
  | { type: 'host.close_room' }
  | { type: 'host.set_chat'; enabled: boolean }
  | { type: 'host.watch_chat'; groupNo: number | null }
  | { type: 'host.chat_send'; groupNo: number; text: string }
  | { type: 'host.chat_delete'; groupNo: number; messageId: number }
  | { type: 'host.set_plan'; items: { id: string; title: string }[] }
  | { type: 'host.set_group_size'; size: number | null }
  | { type: 'host.set_sound'; enabled: boolean }
  | { type: 'host.set_timer'; autoStart: boolean; seconds: number }
  | { type: 'host.timer_start'; seconds: number }
  | { type: 'host.timer_extend'; seconds: number }
  | { type: 'host.timer_stop' }
  | { type: 'host.set_recheck'; enabled: boolean }
  | { type: 'host.set_avoid_repeat'; enabled: boolean }
  | { type: 'host.help_resolve'; groupNo: number };

export type StudentAction =
  | { type: 'student.answer'; choice: Choice }
  | { type: 'student.group_done' }
  | { type: 'student.rename'; name: string }
  | { type: 'student.chat_send'; text: string }
  | { type: 'student.recheck'; choice: Choice }
  | { type: 'student.help_call'; active: boolean };

export type ClientAction = HostAction | StudentAction;

export type ServerMessage<V> =
  | { type: 'welcome'; role: ClientRole; roomCode: string; serverTime: number }
  | { type: 'state'; rev: number; view: V }
  | { type: 'ack'; reqId: string }
  | { type: 'error'; reqId?: string; code: ErrorCode; message: string }
  | { type: 'room_closed' }
  | { type: 'removed' }
  | { type: 'pong' };
