import { byLang, getLang, localized } from '@/lib/i18n';

/** Copy shared by generic components and the network layer. */
const commonCopyJa = {
  loading: '読み込み中…',
  sending: '送信中',
  close: '閉じる',
  cancel: 'キャンセル',
  on: 'オン',
  off: 'オフ',
  reconnecting: '再接続中…',
  logoHome: 'TeachLoop トップへ',
  // \u200B marks where a label may wrap (the step bar uses word-break: keep-all), so a
  // narrow phone shows 「ペアで / 教え合い」, never 「ペアで教え合 / い」.
  steps: ['入室\u200B待機', '理解度を\u200B選択', '回答そろい\u200B待ち', 'ペアで\u200B教え合い'],
  stepsLabel: '進み具合',
  stepCurrent: '（いまここ）',
  stepDone: '（完了）',
  digit: (label: string, i: number) => `${label} ${i}桁目`,
  markAria: (label: string) => `目印 ${label}`,
  qrTitle: (code: string) => `部屋 ${code} の参加用QRコード`,
  network: 'サーバーに接続できませんでした。通信環境を確認して、もう一度お試しください。',
  offline: '通信が切れています。再接続するまで少し待ってから、もう一度お試しください。',
  timeout: '応答がありませんでした。もう一度お試しください。',
  genericError: 'エラーが発生しました。もう一度お試しください。',
  actionFailed: '処理に失敗しました。もう一度お試しください。',
  sendFailed: '送信に失敗しました。',
  sendFailedRetry: '送信に失敗しました。もう一度押してください。',
  roomShort: (code: string) => `部屋 ${code}`,
  sep: '・',
  sentenceGap: '',
  colon: '：',
  paren: (text: string) => `（${text}）`,
  documentTitle: 'TeachLoop — 理解度チェック＆教え合い',
  theme: {
    label: '表示テーマ',
    aria: (name: string) => `表示テーマ：${name}（タップで変更）`,
    menu: (name: string) => `表示テーマ：${name}`,
    names: { system: '端末に合わせる', light: 'ライト', dark: 'ダーク' },
    systemNote: 'スマホやPCの設定で自動で切り替わります',
    projectorHint: 'プロジェクターに映すときはライトが見やすいです',
  },
  language: {
    label: '言語',
    switchToShort: 'EN',
    aria: 'Switch to English (EN)（英語に切り替える）',
  },
  scanner: {
    deniedTitle: 'カメラを使えませんでした',
    unsupportedTitle: 'この端末ではカメラ読み取りが使えません',
    deniedBody:
      'ブラウザの設定でカメラの使用を許可するか、スマホのカメラアプリでQRコードを読み取ってください。部屋番号を入力して参加することもできます。',
    unsupportedBody:
      'スマホのカメラアプリでQRコードを読み取るか、部屋番号を入力して参加してください。',
    video: 'カメラの映像',
    starting: 'カメラを起動中',
    notOurs: 'TeachLoop の参加用QRコードではないようです。',
    aim: '先生の画面のQRコードを枠の中に写してね',
  },
};

const commonCopyEn: typeof commonCopyJa = {
  loading: 'Loading…',
  sending: 'Sending',
  close: 'Close',
  cancel: 'Cancel',
  on: 'On',
  off: 'Off',
  reconnecting: 'Reconnecting…',
  logoHome: 'TeachLoop home',
  steps: ['Waiting', 'Pick', 'Wait for all', 'Teach'],
  stepsLabel: 'Progress',
  stepCurrent: ' (you are here)',
  stepDone: ' (done)',
  digit: (label: string, i: number) => `${label}, digit ${i}`,
  markAria: (label: string) => `Mark ${label}`,
  qrTitle: (code: string) => `QR code to join room ${code}`,
  network: 'Couldn’t reach the server. Check your connection and try again.',
  offline: 'You’re offline. Wait a moment for it to reconnect, then try again.',
  timeout: 'No response. Please try again.',
  genericError: 'Something went wrong. Please try again.',
  actionFailed: 'That didn’t work. Please try again.',
  sendFailed: 'Couldn’t send.',
  sendFailedRetry: 'Couldn’t send. Please tap again.',
  roomShort: (code: string) => `Room ${code}`,
  sep: ' · ',
  sentenceGap: ' ',
  colon: ': ',
  paren: (text: string) => ` (${text})`,
  documentTitle: 'TeachLoop — understanding checks & peer teaching',
  theme: {
    label: 'Theme',
    aria: (name: string) => `Theme: ${name} (tap to change)`,
    menu: (name: string) => `Theme: ${name}`,
    names: { system: 'Match device', light: 'Light', dark: 'Dark' },
    systemNote: 'Follows your phone or computer setting',
    projectorHint: 'Light is easiest to read on a projector',
  },
  language: {
    label: 'Language',
    switchToShort: 'JA',
    aria: '日本語に切り替える (JA · Switch to Japanese)',
  },
  scanner: {
    deniedTitle: 'Couldn’t use the camera',
    unsupportedTitle: 'Camera scanning isn’t available on this device',
    deniedBody:
      'Allow camera access in your browser settings, or scan the QR code with your phone’s camera app. You can also join by entering the room code.',
    unsupportedBody:
      'Scan the QR code with your phone’s camera app, or enter the room code to join.',
    video: 'Camera view',
    starting: 'Starting the camera',
    notOurs: 'That doesn’t look like a TeachLoop QR code.',
    aim: 'Fit the QR code on your teacher’s screen inside the frame',
  },
};

export const commonCopy = localized({ ja: commonCopyJa, en: commonCopyEn });

/** "3分" / "1分30秒" / "45秒" — "3 min" / "1 min 30 s" / "45 s". */
export function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  if (getLang() === 'en') {
    if (m === 0) return `${s} sec`;
    return s === 0 ? `${m} min` : `${m} min ${s} sec`;
  }
  if (m === 0) return `${s}秒`;
  return s === 0 ? `${m}分` : `${m}分${s}秒`;
}

/** 2026年11月29日 / November 29, 2026 */
export function longDate(date: Date = new Date()): string {
  if (getLang() === 'en') {
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  }
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日`;
}

/** 1 → "st", 2 → "nd", 3 → "rd", 11 → "th", … (English place in line). */
export function ordinalSuffix(n: number): string {
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return 'th';
  return ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th';
}

/** A count of people: "12人" / "12". */
export function people(n: number): string {
  return byLang({ ja: `${n}人`, en: `${n}` });
}

/**
 * The server always answers in Japanese (one source of truth for its copy). In English,
 * known messages are translated here; anything unknown falls back to a message per code.
 */
const SERVER_EN: Record<string, string> = {
  '部屋が見つかりません。番号を確認してください。': 'Room not found. Check the code.',
  '現在この部屋は入室が締め切られています。': 'Entry to this room is closed right now.',
  'ただいま部屋をこれ以上作成できません。少し時間をおいてもう一度お試しください。':
    'No more rooms can be created right now. Please try again a little later.',
  'この部屋を操作する権限がありません。': 'You don’t have permission to control this room.',
  '今はこの操作はできません。': 'You can’t do that right now.',
  '入力内容を確認してください。': 'Please check what you entered.',
  'まだ回答した生徒がいません。': 'No students have answered yet.',
  '操作が多すぎます。少し待ってからもう一度お試しください。':
    'Too many actions. Wait a moment and try again.',
  '先生によって退出しました。': 'Your teacher removed you from the room.',
  'エラーが発生しました。もう一度お試しください。': 'Something went wrong. Please try again.',
  '組み直しが続いています。少し待ってからもう一度お試しください。':
    'Reshuffling too often. Wait a moment and try again.',
  'メッセージの送りすぎです。少し待ってから送ってね。':
    'Too many messages. Wait a moment before sending.',
  '選択肢が正しくありません。': 'That choice isn’t valid.',
  '少し待ってからもう一度えらんでね。': 'Wait a moment, then pick again.',
  '少し待ってからもう一度おしてね。': 'Wait a moment, then tap again.',
  '先生をよぶのは少し待ってからにしてね。': 'Wait a moment before calling the teacher again.',
  'タイマーは教え合いのあいだだけ使えます。': 'The timer is only available during peer teaching.',
  '時間の指定が正しくありません。': 'That time isn’t valid.',
  'チャットは今オフになっています。': 'Chat is turned off right now.',
  'チャットは教え合いのあいだだけ使えます。': 'Chat is only available during peer teaching.',
  '先生をよべるのは教え合いのあいだだけです。':
    'You can call the teacher only during peer teaching.',
  'もう一回チェックは今オフになっています。': 'Check again is turned off right now.',
  'もう一回チェックは、教え合いが終わってから答えてね。':
    'Answer the check-again after your group finishes teaching.',
  '問題名を入力してください。': 'Please enter a question title.',
  '名前を入力してください。': 'Please enter your name.',
  'そのグループは見つかりませんでした。': 'That group wasn’t found.',
  'メッセージを入力してください。': 'Please type a message.',
  'そのメッセージは見つかりませんでした。': 'That message wasn’t found.',
  'グループの人数が正しくありません。': 'That group size isn’t valid.',
  'その参加者は見つかりませんでした。': 'That participant wasn’t found.',
  '今はマッチングできません（回答受付中のみ実行できます）。':
    'You can’t match right now (only while collecting answers).',
  '授業が始まっていません。': 'The class hasn’t started.',
  '今は回答を受け付けていません。': 'Answers aren’t being accepted right now.',
  'チャットできる相手がいません。': 'There’s no one to chat with.',
  '先生をよぶは今オフになっています。手をあげて先生に知らせてね。':
    'Calling the teacher is turned off. Raise your hand instead.',
  'おたすけ隊は今オフになっています。': 'The Helper Squad is turned off right now.',
  'おたすけ隊は、教え合いのあいだだけ使えます。':
    'The Helper Squad is only available during peer teaching.',
  'おたすけ隊には、自分のグループが完了してからなれます。':
    'You can join the Helper Squad once your own group is done.',
  'グループはもう完了しているので、おたすけ隊はよべません。':
    'Your group is already done, so there’s no need for a helper.',
  'この声かけは、もう終わっています。': 'That request is no longer open.',
  '今はおたすけに行っていません。': 'You aren’t helping a group right now.',
};

const SERVER_EN_PATTERNS: readonly [RegExp, (m: RegExpMatchArray) => string][] = [
  [/^この部屋は満員です（上限(\d+)人）。$/, (m) => `This room is full (max ${m[1] ?? ''}).`],
  [
    /^部屋の作成が短い時間に集中しています。約(\d+)分後にもう一度お試しください。$/,
    (m) => `Too many rooms were created in a short time. Try again in about ${m[1] ?? ''} min.`,
  ],
  [/^問題リストは(\d+)問までです。$/, (m) => `The question list holds up to ${m[1] ?? ''}.`],
];

const SERVER_EN_BY_CODE: Record<string, string> = {
  ROOM_NOT_FOUND: 'Room not found. Check the code.',
  ROOM_LOCKED: 'Entry to this room is closed right now.',
  ROOM_FULL: 'This room is full.',
  ROOM_LIMIT_REACHED: 'No more rooms can be created right now. Please try again later.',
  UNAUTHORIZED: 'You don’t have permission to control this room.',
  INVALID_STATE: 'You can’t do that right now.',
  INVALID_INPUT: 'Please check what you entered.',
  NO_ANSWERS: 'No students have answered yet.',
  RATE_LIMITED: 'Too many actions. Wait a moment and try again.',
  REMOVED: 'Your teacher removed you from the room.',
};

export function localizeServerMessage(code: string, message: string): string {
  if (getLang() === 'ja') return message;
  const exact = SERVER_EN[message];
  if (exact) return exact;
  for (const [re, render] of SERVER_EN_PATTERNS) {
    const m = message.match(re);
    if (m) return render(m);
  }
  return SERVER_EN_BY_CODE[code] ?? commonCopyEn.genericError;
}
