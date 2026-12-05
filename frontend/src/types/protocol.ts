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
  /** Written by a visiting おたすけ隊 helper (not a member of this group). */
  fromHelper: boolean;
}

export interface Partner {
  name: string;
  role: Role;
  /** 教え合い完了: this partner has checked off. */
  checked: boolean;
}

export interface MatchInfo {
  groupNo: number;
  groupType: GroupType;
  myRole: Role;
  /**
   * 教え合い完了 is unanimous: done once every member still in the room has checked off
   * (latched: it never goes back). See SPEC.md §5.1 "Group done".
   */
  done: boolean;
  /** This student has checked off. */
  myChecked: boolean;
  /** Members still in the room who have checked off (incl. me). */
  checkedCount: number;
  /** Members still in the room (removed students drop out). */
  memberCount: number;
  partners: Partner[];
  /** Group chat; null when chat is off or the student has no partner. */
  chat: ChatMessageView[] | null;
  /** 先生をよぶ: when someone in this group called the teacher (epoch ms); null = no call. */
  helpCalledAt: number | null;
  /** Place in the teacher's queue (1 = the teacher comes here next); null = no call. */
  helpOrder: number | null;
  /** おたすけ隊: this group's request for a peer helper; null = no request, no visit. */
  peerHelp: PeerHelpView | null;
  /** おたすけ隊 helpers on standby and online right now (0 when the squad is off). */
  squadStandby: number;
}

/** おたすけ隊, from the helper's side: off = not in the squad. */
export type SquadStatus = 'off' | 'standby' | 'offered' | 'helping';
/** おたすけ隊, from the requesting group's side. */
export type PeerHelpStatus = 'searching' | 'waiting' | 'helping';

/**
 * おたすけ隊 for a group that asked for help (overlay: the helper stays in their group).
 * - searching: an offer is out to one helper (who has a few seconds to answer);
 * - waiting: nobody is free right now: the next free helper is asked automatically;
 * - helping: a helper accepted and is with the group.
 */
export interface PeerHelpView {
  status: PeerHelpStatus;
  /** Epoch ms: when the group asked (the queue is oldest first). */
  requestedAt: number;
  /** Only while helping. */
  helperName: string | null;
  /** Epoch ms the helper accepted; only while helping. */
  since: number | null;
}

export interface SquadOffer {
  groupNo: number;
  groupType: GroupType;
  /** Epoch ms (server clock). */
  expiresAt: number;
  durationSec: number;
}

export interface SquadMember {
  name: string;
  role: Role;
}

export interface SquadVisit {
  groupNo: number;
  groupType: GroupType;
  /** Epoch ms. */
  since: number;
  members: SquadMember[];
  /** The visited group's chat; null when chat is off (or the group has one member). */
  chat: ChatMessageView[] | null;
}

/** おたすけ隊 from the helper's side. Offered once the student's own group is done. */
export interface SquadView {
  status: SquadStatus;
  /** The last offer ran out without an answer (the helper left standby); cleared on rejoin. */
  missed: boolean;
  /** Only while offered. */
  offer: SquadOffer | null;
  /** Only while helping. */
  visit: SquadVisit | null;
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
  /** 先生をよぶ is on for this room. */
  helpCallEnabled: boolean;
  /** おたすけ隊 is on for this room. */
  helperSquadEnabled: boolean;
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
  /** おたすけ隊: MATCHED, squad on, and this student's own group is done; else null. */
  squad: SquadView | null;
  /** Groups this student went to help as おたすけ隊 (this session). */
  helpedCount: number;
}

export interface ParticipantView {
  id: string;
  name: string;
  online: boolean;
}

export interface GroupMemberView {
  name: string;
  role: Role;
  /** 教え合い完了: this member has checked off. */
  checked: boolean;
  /** もう一回チェック answer; null = not (yet) answered. */
  recheck: Choice | null;
  /** おたすけ隊 (this member is still in this group; helping is an overlay elsewhere). */
  squad: SquadStatus;
  /** The group they are helping (only while helping). */
  visitingGroupNo: number | null;
}

export interface GroupView {
  groupNo: number;
  groupType: GroupType;
  /** Every member still in the room checked off (latched). */
  done: boolean;
  /** Members still in the room who have checked off. */
  checkedCount: number;
  /** Members still in the room (removed students drop out). */
  memberCount: number;
  members: GroupMemberView[];
  messageCount: number;
  /** 先生をよぶ (epoch ms); null = no open call. */
  helpCalledAt: number | null;
  /** おたすけ隊 request / visit; null = neither. */
  peerHelp: PeerHelpView | null;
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
  helpCallEnabled: boolean;
  helperSquadEnabled: boolean;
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
  | { type: 'host.help_resolve'; groupNo: number }
  | { type: 'host.set_help_call'; enabled: boolean }
  | { type: 'host.set_helper_squad'; enabled: boolean };

export type StudentAction =
  | { type: 'student.answer'; choice: Choice }
  /** 教え合い完了: check off (true) or undo while the group still waits (false). */
  | { type: 'student.group_done'; checked: boolean }
  | { type: 'student.rename'; name: string }
  /** `visit`: into the chat of the group this おたすけ隊 helper is visiting. */
  | { type: 'student.chat_send'; text: string; visit?: boolean }
  | { type: 'student.recheck'; choice: Choice }
  | { type: 'student.help_call'; active: boolean }
  /** おたすけ隊: join (standby) or leave the squad. */
  | { type: 'student.squad_join'; active: boolean }
  /** おたすけ隊: answer the offer for `groupNo` (a stale answer is refused). */
  | { type: 'student.squad_respond'; groupNo: number; accept: boolean }
  /** おたすけ隊: done helping → back on standby. */
  | { type: 'student.squad_finish' }
  /** おたすけ隊をよぶ (true) / cancel, or thank and end a visit (false). */
  | { type: 'student.peer_call'; active: boolean };

export type ClientAction = HostAction | StudentAction;

export type ServerMessage<V> =
  | { type: 'welcome'; role: ClientRole; roomCode: string; serverTime: number }
  | { type: 'state'; rev: number; view: V }
  | { type: 'ack'; reqId: string }
  | { type: 'error'; reqId?: string; code: ErrorCode; message: string }
  | { type: 'room_closed' }
  | { type: 'removed' }
  | { type: 'pong' };
