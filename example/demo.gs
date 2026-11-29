/**
 * 理解度可視化＆教え合いマッチング Webアプリ（Google Apps Script / V8）
 * GAS上では Code.gs としてデプロイする。仕様は CLAUDE.md を参照。
 */

// ===== 定数 =====
const SHEET_STATE = '状態';
const SHEET_PARTICIPANTS = '参加者';
const SHEET_ANSWERS = '回答';
const SHEET_MATCHES = 'マッチング';
const SHEET_HISTORY = '履歴';

const STATUS = { WAITING: 'WAITING', ANSWERING: 'ANSWERING', MATCHED: 'MATCHED', ENDED: 'ENDED' };
const CHOICES = ['ok', 'unsure', 'help'];
const TZ = 'Asia/Tokyo';

const SHEET_DEFS = [
  { name: SHEET_STATE, headers: ['round', 'status', 'title'], defaultRow: [1, STATUS.WAITING, '第1問'] },
  { name: SHEET_PARTICIPANTS, headers: ['studentId', 'name', 'joinedAt', 'lastActive'] },
  { name: SHEET_ANSWERS, headers: ['round', 'studentId', 'name', 'choice', 'timestamp'] },
  { name: SHEET_MATCHES, headers: ['round', 'groupNo', 'groupType', 'studentId', 'name', 'role', 'done'] },
  { name: SHEET_HISTORY, headers: ['round', 'title', 'studentId', 'name', 'choice', 'groupNo', 'done', 'timestamp'] }
];

const CACHE_SNAPSHOT_KEY = 'snapshot_v2';
const CACHE_SNAPSHOT_TTL = 2; // 秒：40人の同時ポーリングでもシート読み込みを抑える
const CACHE_INIT_KEY = 'sheets_ready_v2';
const LOCK_WAIT_MS = 25000; // 20〜40人の同時書き込みでも待てるように
const BUSY_MESSAGE = 'アクセスが集中しています。数秒後にもう一度押してください。';
const PROP_SESSION_STARTED = 'sessionStartedAt';

// ===== ルーティング =====
function doGet(e) {
  initSheetsIfNeeded();
  const role = (e && e.parameter && e.parameter.role) === 'teacher' ? 'teacher' : 'student';
  const template = HtmlService.createTemplateFromFile(role);
  template.appUrl = ScriptApp.getService().getUrl();

  return template.evaluate()
    .setTitle(role === 'teacher' ? '【先生用】理解度＆教え合いアプリ' : '理解度＆教え合いアプリ')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

// ===== シート初期化 =====
/**
 * 必要なシートとヘッダーを保証する（旧バージョンのヘッダーも自動で更新）
 */
function initSheetsIfNeeded() {
  const cache = CacheService.getScriptCache();
  if (cache.get(CACHE_INIT_KEY)) return;

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  SHEET_DEFS.forEach(def => {
    let sheet = ss.getSheetByName(def.name);
    if (!sheet) sheet = ss.insertSheet(def.name);

    const headerRange = sheet.getRange(1, 1, 1, def.headers.length);
    const current = headerRange.getValues()[0].map(String);
    if (current.join('|') !== def.headers.join('|')) {
      headerRange.setValues([def.headers]).setFontWeight('bold');
      sheet.setFrozenRows(1);
    }
    if (def.defaultRow && String(sheet.getRange(2, 1).getValue()) === '') {
      sheet.getRange(2, 1, 1, def.defaultRow.length).setValues([def.defaultRow]);
    }
  });
  cache.put(CACHE_INIT_KEY, '1', 21600);
}

// ===== 共通ヘルパー =====
function sheet_(name) {
  return SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name);
}

function now_() {
  return Utilities.formatDate(new Date(), TZ, 'yyyy/MM/dd HH:mm:ss');
}

/** セル値を文字列化（スプレッドシートが日付や真偽値に自動変換した値も扱える） */
function str_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, TZ, 'yyyy/MM/dd HH:mm:ss');
  if (v === null || v === undefined) return '';
  return String(v);
}

function isTrue_(v) {
  return v === true || String(v).toUpperCase() === 'TRUE';
}

/** データ行（2行目以降）を取得 */
function getDataRows_(sheet) {
  const lastRow = sheet.getLastRow();
  const lastCol = sheet.getLastColumn();
  if (lastRow <= 1 || lastCol === 0) return [];
  return sheet.getRange(2, 1, lastRow - 1, lastCol).getValues()
    .filter(row => row[0] !== '' && row[0] !== null);
}

/** データ行（2行目以降）をクリア */
function clearDataRows_(sheet) {
  const lastRow = sheet.getLastRow();
  if (lastRow > 1) sheet.getRange(2, 1, lastRow - 1, sheet.getMaxColumns()).clearContent();
}

/** 入力文字列の整形（長さ制限＆数式インジェクション対策） */
function cleanText_(value, maxLen) {
  let s = String(value === undefined || value === null ? '' : value).replace(/[\r\n\t]/g, ' ').trim();
  if (s.length > maxLen) s = s.slice(0, maxLen);
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return s;
}

function cleanId_(value) {
  const s = String(value || '').trim();
  if (!/^[A-Za-z0-9_\-]{4,64}$/.test(s)) throw new Error('生徒IDが正しくありません。ページを再読み込みしてください。');
  return s;
}

/**
 * 書き込み処理を排他ロック付きで実行する。
 * flush → キャッシュ破棄をロック解放前に行い、同時アクセス時の競合を防ぐ。
 */
function withLock_(writeFn) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(LOCK_WAIT_MS)) {
    throw new Error(BUSY_MESSAGE);
  }
  try {
    initSheetsIfNeeded();
    const result = writeFn();
    SpreadsheetApp.flush();
    CacheService.getScriptCache().remove(CACHE_SNAPSHOT_KEY);
    return result;
  } finally {
    lock.releaseLock();
  }
}

// ===== スナップショット（全員共通の現在データ） =====
/** 状態シートの1行だけを読む（ロック内の処理を軽くするため） */
function readState_() {
  const r = sheet_(SHEET_STATE).getRange(2, 1, 1, 3).getValues()[0];
  return {
    round: Number(r[0]) || 1,
    status: STATUS[String(r[1])] ? String(r[1]) : STATUS.WAITING,
    title: str_(r[2]) || '第1問'
  };
}

function readSnapshot_() {
  const state = readState_();

  const participants = getDataRows_(sheet_(SHEET_PARTICIPANTS)).map(r => ({
    studentId: str_(r[0]), name: str_(r[1]), joinedAt: str_(r[2])
  }));

  const answers = getDataRows_(sheet_(SHEET_ANSWERS))
    .filter(r => Number(r[0]) === state.round)
    .map(r => ({ studentId: str_(r[1]), name: str_(r[2]), choice: str_(r[3]), timestamp: str_(r[4]) }));

  const matches = getDataRows_(sheet_(SHEET_MATCHES))
    .filter(r => Number(r[0]) === state.round)
    .map(r => ({
      groupNo: Number(r[1]), groupType: str_(r[2]), studentId: str_(r[3]),
      name: str_(r[4]), role: str_(r[5]), done: isTrue_(r[6])
    }));

  return { state: state, participants: participants, answers: answers, matches: matches };
}

/** 短時間キャッシュ付きでスナップショットを取得（fresh=true で常に最新を読む） */
function getSnapshot_(fresh) {
  const cache = CacheService.getScriptCache();
  if (!fresh) {
    const cached = cache.get(CACHE_SNAPSHOT_KEY);
    if (cached) {
      try { return JSON.parse(cached); } catch (e) { /* 読み直す */ }
    }
  }
  initSheetsIfNeeded();
  const snap = readSnapshot_();
  try { cache.put(CACHE_SNAPSHOT_KEY, JSON.stringify(snap), CACHE_SNAPSHOT_TTL); } catch (e) { /* サイズ超過時は無視 */ }
  return snap;
}

function setState_(round, status, title) {
  sheet_(SHEET_STATE).getRange(2, 1, 1, 3).setValues([[round, status, cleanText_(title, 40)]]);
}

// ===== 生徒用 API =====
/**
 * 【生徒用】入室登録（待機室に表示されるようにする）。同じIDなら名前と最終アクセスを更新。
 */
function registerParticipant(studentId, name) {
  const id = cleanId_(studentId);
  const cleanName = cleanText_(name, 20);
  if (!cleanName) throw new Error('名前を入力してください。');

  withLock_(() => {
    const sheet = sheet_(SHEET_PARTICIPANTS);
    const rows = getDataRows_(sheet);
    const now = now_();
    const idx = rows.findIndex(r => str_(r[0]) === id);
    if (idx >= 0) {
      sheet.getRange(idx + 2, 2, 1, 3).setValues([[cleanName, rows[idx][2] || now, now]]);
    } else {
      sheet.getRange(rows.length + 2, 1, 1, 4).setValues([[id, cleanName, now, now]]);
    }
  });
  return buildStudentState_(getSnapshot_(true), id);
}

/**
 * 【生徒用】理解度を送信・変更する
 */
function submitAnswer(studentId, name, choice) {
  const id = cleanId_(studentId);
  const cleanName = cleanText_(name, 20);
  if (CHOICES.indexOf(choice) < 0) throw new Error('選択肢が正しくありません。');

  withLock_(() => {
    const state = readState_();
    if (state.status !== STATUS.ANSWERING) return; // 受付時間外は何もしない

    const now = now_();
    const sheet = sheet_(SHEET_ANSWERS);
    const rows = getDataRows_(sheet);
    const idx = rows.findIndex(r => str_(r[1]) === id && Number(r[0]) === state.round);
    const rowValues = [[state.round, id, cleanName, choice, now]];
    if (idx >= 0) {
      sheet.getRange(idx + 2, 1, 1, 5).setValues(rowValues);
    } else {
      sheet.getRange(rows.length + 2, 1, 1, 5).setValues(rowValues);
    }
    touchParticipant_(id, cleanName, now);
  });
  return buildStudentState_(getSnapshot_(true), id);
}

/**
 * 【生徒用】自分のグループの教え合いを「完了」にする
 */
function markGroupDone(studentId) {
  const id = cleanId_(studentId);
  withLock_(() => {
    const state = readState_();
    if (state.status !== STATUS.MATCHED) return;

    const sheet = sheet_(SHEET_MATCHES);
    const rows = getDataRows_(sheet);
    const mine = rows.find(r => str_(r[3]) === id && Number(r[0]) === state.round);
    if (!mine) return;
    const groupNo = Number(mine[1]);
    const doneCol = rows.map(r =>
      [(Number(r[0]) === state.round && Number(r[1]) === groupNo) ? 'TRUE' : r[6]]);
    sheet.getRange(2, 7, doneCol.length, 1).setValues(doneCol);
  });
  return buildStudentState_(getSnapshot_(true), id);
}

/**
 * 【生徒用】最新の画面状態を取得（ポーリング用・読み取りのみ）
 */
function getStudentState(studentId) {
  return buildStudentState_(getSnapshot_(false), String(studentId || ''));
}

/** 参加者シートに未登録なら追加する（登録済みなら何も書かない）。ロック内で呼ぶこと */
function touchParticipant_(id, name, now) {
  const sheet = sheet_(SHEET_PARTICIPANTS);
  const lastRow = sheet.getLastRow();
  const ids = lastRow > 1 ? sheet.getRange(2, 1, lastRow - 1, 1).getValues() : [];
  if (ids.some(r => str_(r[0]) === id)) return;
  if (name) sheet.getRange(lastRow + 1, 1, 1, 4).setValues([[id, name, now, now]]);
}

function buildStudentState_(snap, studentId) {
  const s = snap.state;
  const myAnswerRow = snap.answers.find(a => a.studentId === studentId);
  const isRegistered = snap.participants.some(p => p.studentId === studentId);

  let matchInfo = null;
  if (s.status === STATUS.MATCHED) {
    const me = snap.matches.find(m => m.studentId === studentId);
    if (me) {
      matchInfo = {
        groupNo: me.groupNo,
        groupType: me.groupType,
        myRole: me.role,
        done: me.done,
        partners: snap.matches
          .filter(m => m.groupNo === me.groupNo && m.studentId !== studentId)
          .map(m => ({ name: m.name, role: m.role }))
      };
    }
  }

  return {
    round: s.round,
    status: s.status,
    title: s.title,
    isRegistered: isRegistered,
    totalJoined: Math.max(snap.participants.length, snap.answers.length),
    totalAnswered: snap.answers.length,
    myAnswer: myAnswerRow ? myAnswerRow.choice : null,
    matchInfo: matchInfo
  };
}

// ===== 先生用 API =====
/**
 * 【先生用】集計・参加者・マッチング状況を取得
 */
function getTeacherState() {
  return buildTeacherState_(getSnapshot_(false));
}

function buildTeacherState_(snap) {
  const s = snap.state;
  const byChoice = { ok: [], unsure: [], help: [] };
  const answeredIds = {};
  snap.answers.forEach(a => {
    answeredIds[a.studentId] = true;
    (byChoice[a.choice] || byChoice.help).push(a.name);
  });

  const unanswered = snap.participants
    .filter(p => !answeredIds[p.studentId])
    .map(p => p.name);

  const groupMap = {};
  snap.matches.forEach(m => {
    if (!groupMap[m.groupNo]) {
      groupMap[m.groupNo] = { groupNo: m.groupNo, groupType: m.groupType, done: m.done, members: [] };
    }
    groupMap[m.groupNo].done = groupMap[m.groupNo].done && m.done;
    groupMap[m.groupNo].members.push({ name: m.name, role: m.role });
  });
  const groups = s.status === STATUS.MATCHED
    ? Object.keys(groupMap).map(Number).sort((a, b) => a - b).map(k => groupMap[k])
    : [];

  return {
    round: s.round,
    status: s.status,
    title: s.title,
    participants: snap.participants.map(p => p.name),
    totalJoined: Math.max(snap.participants.length, snap.answers.length),
    totalAnswered: snap.answers.length,
    okNames: byChoice.ok,
    unsureNames: byChoice.unsure,
    helpNames: byChoice.help,
    unansweredNames: unanswered,
    groups: groups,
    doneGroups: groups.filter(g => g.done).length,
    summary: s.status === STATUS.ENDED ? buildSessionSummary_(snap) : null
  };
}

/**
 * 【先生用】授業スタート（WAITING → ANSWERING）
 */
function startSession(firstTitle) {
  withLock_(() => {
    const state = readState_();
    if (state.status !== STATUS.WAITING) return;
    clearDataRows_(sheet_(SHEET_ANSWERS));
    clearDataRows_(sheet_(SHEET_MATCHES));
    PropertiesService.getScriptProperties().setProperty(PROP_SESSION_STARTED, now_());
    setState_(1, STATUS.ANSWERING, cleanText_(firstTitle, 40) || '第1問');
  });
  return buildTeacherState_(getSnapshot_(true));
}

/**
 * 【先生用】マッチングを実行（ANSWERING → MATCHED）。MATCHED中に押すと組み直し。
 */
function runMatching() {
  withLock_(() => {
    const snap = readSnapshot_();
    const state = snap.state;
    if (state.status !== STATUS.ANSWERING && state.status !== STATUS.MATCHED) {
      throw new Error('今はマッチングできません（回答受付中のみ実行できます）。');
    }
    if (snap.answers.length === 0) throw new Error('まだ回答した生徒がいません。');

    const lists = { ok: [], unsure: [], help: [] };
    snap.answers.forEach(a => {
      (lists[a.choice] || lists.help).push({ studentId: a.studentId, name: a.name });
    });
    const groups = buildGroups_(shuffle_(lists.ok), shuffle_(lists.unsure), shuffle_(lists.help));

    const out = [];
    groups.forEach((g, idx) => {
      g.members.forEach(m => {
        out.push([state.round, idx + 1, g.type, m.studentId, m.name, m.role, 'FALSE']);
      });
    });
    const sheet = sheet_(SHEET_MATCHES);
    const oldLast = sheet.getLastRow();
    if (out.length) sheet.getRange(2, 1, out.length, 7).setValues(out);
    if (oldLast > out.length + 1) {
      sheet.getRange(out.length + 2, 1, oldLast - out.length - 1, sheet.getMaxColumns()).clearContent();
    }
    setState_(state.round, STATUS.MATCHED, state.title);
  });
  return buildTeacherState_(getSnapshot_(true));
}

/**
 * 【先生用】現在のラウンドを履歴に保存して次の問題へ（→ ANSWERING）
 */
function nextRound(nextTitle) {
  withLock_(() => {
    const snap = readSnapshot_();
    const state = snap.state;
    if (state.status !== STATUS.ANSWERING && state.status !== STATUS.MATCHED) {
      throw new Error('授業が始まっていません。');
    }
    archiveRound_(snap);
    const newRound = state.round + 1;
    setState_(newRound, STATUS.ANSWERING, cleanText_(nextTitle, 40) || ('第' + newRound + '問'));
    SpreadsheetApp.flush(); // 状態の切り替えを先に確定させてから古いデータを消す
    clearDataRows_(sheet_(SHEET_ANSWERS));
    clearDataRows_(sheet_(SHEET_MATCHES));
  });
  return buildTeacherState_(getSnapshot_(true));
}

/**
 * 【先生用】授業を終了（→ ENDED）。現在のラウンドは履歴に保存。
 */
function endSession() {
  withLock_(() => {
    const snap = readSnapshot_();
    const state = snap.state;
    if (state.status === STATUS.ENDED) return;
    if (state.status === STATUS.ANSWERING || state.status === STATUS.MATCHED) {
      archiveRound_(snap);
    }
    setState_(state.round, STATUS.ENDED, state.title);
    SpreadsheetApp.flush();
    clearDataRows_(sheet_(SHEET_ANSWERS));
    clearDataRows_(sheet_(SHEET_MATCHES));
  });
  return buildTeacherState_(getSnapshot_(true));
}

/**
 * 【先生用】待機室（最初）にリセット（→ WAITING）。参加者・回答・マッチングを消去。履歴は残る。
 */
function resetSession() {
  withLock_(() => {
    clearDataRows_(sheet_(SHEET_PARTICIPANTS));
    clearDataRows_(sheet_(SHEET_ANSWERS));
    clearDataRows_(sheet_(SHEET_MATCHES));
    PropertiesService.getScriptProperties().deleteProperty(PROP_SESSION_STARTED);
    setState_(1, STATUS.WAITING, '第1問');
  });
  return buildTeacherState_(getSnapshot_(true));
}

/** 現在のラウンドの回答とグループを履歴シートに追記（ロック内で呼ぶこと） */
function archiveRound_(snap) {
  if (snap.answers.length === 0) return;
  const matchById = {};
  snap.matches.forEach(m => { matchById[m.studentId] = m; });
  const rows = snap.answers.map(a => {
    const m = matchById[a.studentId];
    return [
      snap.state.round, cleanText_(snap.state.title, 40), a.studentId, cleanText_(a.name, 20), a.choice,
      m ? m.groupNo : '', m ? (m.done ? 'TRUE' : 'FALSE') : '', a.timestamp
    ];
  });
  const sheet = sheet_(SHEET_HISTORY);
  sheet.getRange(sheet.getLastRow() + 1, 1, rows.length, 8).setValues(rows);
}

/** 今回の授業（startSession 以降）のラウンド別集計 */
function buildSessionSummary_(snap) {
  const startedAt = PropertiesService.getScriptProperties().getProperty(PROP_SESSION_STARTED) || '';
  const rows = getDataRows_(sheet_(SHEET_HISTORY)).filter(r => str_(r[7]) >= startedAt);

  const roundMap = {};
  rows.forEach(r => {
    const round = Number(r[0]);
    if (!roundMap[round]) {
      roundMap[round] = { round: round, title: str_(r[1]), ok: 0, unsure: 0, help: 0, groups: {}, ids: {} };
    }
    const rm = roundMap[round];
    if (rm.ids[str_(r[2])]) return;
    rm.ids[str_(r[2])] = true;
    const choice = str_(r[4]);
    if (rm[choice] !== undefined) rm[choice]++;
    if (str_(r[5]) !== '') {
      const g = str_(r[5]);
      rm.groups[g] = (rm.groups[g] === undefined ? true : rm.groups[g]) && isTrue_(r[6]);
    }
  });

  const rounds = Object.keys(roundMap).map(Number).sort((a, b) => a - b).map(k => {
    const rm = roundMap[k];
    const groupKeys = Object.keys(rm.groups);
    return {
      round: rm.round, title: rm.title,
      answered: rm.ok + rm.unsure + rm.help,
      ok: rm.ok, unsure: rm.unsure, help: rm.help,
      groupCount: groupKeys.length,
      doneCount: groupKeys.filter(g => rm.groups[g]).length
    };
  });

  return { totalJoined: snap.participants.length, roundCount: rounds.length, rounds: rounds };
}

// ===== マッチングアルゴリズム =====
/**
 * ok=教えられる / unsure=だいたいOK・確認したい / help=教えてほしい
 * 1. ok と help を1対1でペアにする
 * 2. help が余れば ok のグループに2人目として追加（1対2）
 * 3. まだ余れば unsure と1対1でペア（unsure が教える役）
 * 4. それでも余れば人数の少ないグループへ順に追加（教えられる人が0人なら全員で先生と確認）
 * 5. 余った ok / unsure は混ぜて2人組（奇数なら最後を3人組）で確認し合う
 * 1人だけのグループは作らない（回答者が1人のときを除く）
 */
function buildGroups_(okList, unsureList, helpList) {
  const ok = okList.slice();
  const unsure = unsureList.slice();
  const help = helpList.slice();
  const as = (s, role) => ({ studentId: s.studentId, name: s.name, role: role });
  const total = ok.length + unsure.length + help.length;
  if (total === 0) return [];

  if (total === 1) {
    if (ok.length) return [{ type: 'share', members: [as(ok[0], 'teach')] }];
    if (unsure.length) return [{ type: 'share', members: [as(unsure[0], 'share')] }];
    return [{ type: 'all_help', members: [as(help[0], 'learn')] }];
  }

  const teachGroups = [];
  const smallest = () => teachGroups.reduce((a, b) => (b.members.length < a.members.length ? b : a));

  // 1. ok × help 1対1
  while (ok.length && help.length) {
    teachGroups.push({ type: 'teach_pair', members: [as(ok.shift(), 'teach'), as(help.shift(), 'learn')] });
  }
  // 2. 余った help を ok グループへ（1対2）
  for (let i = 0; help.length && i < teachGroups.length; i++) {
    teachGroups[i].members.push(as(help.shift(), 'learn'));
  }
  // 3. 余った help を unsure と1対1
  while (unsure.length && help.length) {
    teachGroups.push({ type: 'teach_pair', members: [as(unsure.shift(), 'teach'), as(help.shift(), 'learn')] });
  }
  // 4. まだ余った help
  const extraGroups = [];
  if (help.length) {
    if (teachGroups.length === 0) {
      extraGroups.push({ type: 'all_help', members: help.splice(0).map(s => as(s, 'learn')) });
    } else {
      while (help.length) smallest().members.push(as(help.shift(), 'learn'));
    }
  }

  // 5. 余った ok / unsure を交互に混ぜて確認し合うグループへ
  const pool = [];
  while (ok.length || unsure.length) {
    if (ok.length) pool.push({ s: ok.shift(), kind: 'ok' });
    if (unsure.length) pool.push({ s: unsure.shift(), kind: 'unsure' });
  }
  const shareGroups = [];
  if (pool.length === 1) {
    // 1人だけ余った → 一番人数の少ない教え合いグループに合流
    const p = pool[0];
    smallest().members.push(as(p.s, p.kind === 'ok' ? 'teach' : 'share'));
  } else if (pool.length >= 2) {
    for (let i = 0; i < pool.length; i += 2) {
      const size = (pool.length - i === 3) ? 3 : 2;
      shareGroups.push({ type: 'share', members: pool.slice(i, i + size).map(p => as(p.s, 'share')) });
      if (size === 3) break;
    }
  }

  return teachGroups.concat(shareGroups, extraGroups);
}

/** 配列をシャッフルして返す */
function shuffle_(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const t = arr[i]; arr[i] = arr[j]; arr[j] = t;
  }
  return arr;
}
