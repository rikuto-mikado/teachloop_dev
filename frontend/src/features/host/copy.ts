import type { Status } from '@/types/protocol';

/** Host-facing copy, ported from the prototype's teacher.html (deviations: CLAUDE.md §5.6). */
export const statusLabel: Record<Status, string> = {
  WAITING: '⏳ 待機中（入室受付）',
  ANSWERING: '✍️ 回答受付中',
  MATCHED: '🤝 教え合い中',
  ENDED: '🏁 授業終了',
};

export const hostCopy = {
  headerTitle: (status: Status, title: string) =>
    `${status === 'WAITING' ? '授業前' : title}（先生用）`,
  roomCodeLabel: '部屋番号',
  privacyOff: '👁️ 生徒名を隠す（プロジェクター投影用）',
  privacyOn: '🙈 生徒名を表示する',
  showQr: '📱 QRコード表示',
  copyInvite: '招待URLをコピー',
  copied: '生徒用URLをコピーしました！',
  copyFailed: 'コピーできませんでした。URLを長押し（右クリック）してコピーしてください。',
  lock: '入室を締め切る',
  unlock: '締め切りを解除する',
  lockedBadge: '締め切り中',
  lockedToast: '入室を締め切りました。参加済みの生徒は再接続できます。',
  unlockedToast: '入室の受付を再開しました。',
  participants: (count: number, max: number) => `${count} / ${max}人`,
  connection: { open: '接続中', reconnecting: '再接続中…', connecting: '接続しています…' },
  menu: 'その他の操作',

  control: {
    // legacy: the prototype allowed an empty title (→ 第N問). Titles are now required (§5.6).
    titleLabelFirst: '最初の問題名',
    titleLabelNext: (round: number) => `次の問題名（第${round + 1}問）`,
    required: '必須',
    placeholder: '例：一次関数のグラフをかこう',
    titleRequired: '問題名を入力してください。生徒の画面に表示されます。',
    quickFill: (n: number) => `「第${n}問」にする`,
    quickFillHint: '番号だけでもOKです',
    preview: (title: string) => `生徒の画面には「${title}」と表示されます。`,
    ctaBlocked: '問題名を入力すると押せます',
    start: '🚀 授業スタート（第1問を開始）',
    match: '🤝 マッチング開始！',
    next: '➡️ 次の問題へ進む',
    rematch: '🔀 組み直す',
    reset: '🔄 待機室（最初）にリセット',
    end: '🏁 授業を終了する',
    hintWaiting: (n: number) => `現在 ${n} 人が入室しています。`,
    hintAnsweringEmpty: '回答が届くとマッチングできるようになります。',
    hintAnswering: (answered: number, joined: number) =>
      `回答済み ${answered} / ${joined} 人。そろったらマッチングしましょう。`,
    hintMatched: '教え合いが終わったら次の問題へ進みましょう。',
    hintEnded: '次の授業を始めるときにリセットしてください。',
  },

  confirm: {
    startEmpty: {
      title: 'まだ誰も入室していません。授業をスタートしますか？',
      confirmLabel: 'スタートする',
    },
    matchUnanswered: (n: number) => ({
      title: `まだ ${n} 人が未回答です。マッチングを開始しますか？`,
      description: '（未回答の人はペアに入りません）',
      confirmLabel: 'マッチングする',
    }),
    rematch: {
      title: 'ペア・グループを組み直しますか？（教え合い完了の記録もリセットされます）',
      confirmLabel: '組み直す',
    },
    end: {
      title: '今日の授業を終了しますか？',
      description: '現在の問題の結果は「今日の授業のまとめ」に記録されます。',
      confirmLabel: '授業を終了する',
    },
    reset: {
      title: '待機室（最初の状態）にリセットしますか？',
      description:
        '回答・マッチング・今日のまとめが消去されます。接続中の生徒は待機室にもどり、接続していない生徒は参加者リストから外れます。',
      confirmLabel: 'リセットする',
    },
    remove: (name: string) => ({
      title: `${name} さんを退出させますか？`,
      description:
        'この生徒の画面は退出画面に切り替わり、席が1つ空きます。締め切り中でなければ、もう一度参加できます。',
      confirmLabel: '退出させる',
    }),
    close: {
      title: '部屋を閉じますか？',
      description:
        '参加中の全員の画面が終了画面に切り替わり、この部屋の記録はすべて消えます。この操作は取り消せません。',
      confirmLabel: '部屋を閉じる',
    },
  },

  lobby: {
    title: '🚪 待機室',
    countSuffix: '人が入室中',
    empty: 'まだ誰も入室していません',
    hint: '生徒にURLかQRコードで入室してもらい、そろったら「授業スタート」を押してください。',
    howToJoin: '参加方法',
    howToJoinSteps: (host: string) => [
      `${host}/join を開く`,
      '部屋番号を入力する（QRコードなら読み取るだけ）',
    ],
    offline: '接続が切れています',
  },

  stats: {
    answered: '回答済み: ',
    joined: ' / 入室 ',
    peopleSuffix: ' 人',
    segOk: '😄 わかった',
    segUnsure: '🤔 だいたい',
    segHelp: '🙋 教えて',
    segNone: (n: number) => `未回答 ${n}人`,
    boxOk: (n: number) => `😄 わかった（教えられる）：${n}人`,
    boxUnsure: (n: number) => `🤔 だいたいOK・確認したい：${n}人`,
    boxHelp: (n: number) => `🙋 教えてほしい：${n}人`,
    boxNone: (n: number) => `🤔 考え中・未回答：${n}人`,
    none: 'なし',
  },

  groups: {
    title: '🤝 ペア・グループ一覧',
    progress: (done: number, total: number) => `✅ 教え合い完了：${done} / ${total} グループ`,
    group: (n: number) => `グループ ${n}`,
    allHelp: '全員で先生と確認',
    done: '✅ 完了',
    roles: { teach: '教える', learn: '教わる', share: '確認し合う' },
  },

  summary: {
    title: '📊 今日の授業のまとめ',
    joined: '参加人数',
    rounds: '実施した問題数',
    okRate: '平均「わかった」率',
    columns: ['問題', '回答', '😄 わかった', '🤔 だいたい', '🙋 教えて', '教え合い完了'],
    answeredSuffix: '人',
    empty: '記録された回答はありません',
  },

  participantsModal: {
    title: '参加者',
    description: (count: number, max: number) =>
      `${count} / ${max}人が参加しています。席を空けたいときは、退出させることができます。`,
    online: 'オンライン',
    offline: 'オフライン',
    remove: '退出させる',
    empty: 'まだ誰も入室していません',
    removed: (name: string) => `${name} さんを退出させました`,
  },

  chat: {
    settingsTitle: '授業の設定',
    label: 'グループチャット',
    labelWithEmoji: '💬 グループチャット',
    description:
      'ペア・グループのメンバーどうしで、教え合いのあいだだけ話せます。先生はすべてのチャットを見守れて、メッセージの削除もできます。',
    shortLabel: 'チャット',
    on: 'グループチャットをオンにしました',
    off: 'グループチャットをオフにしました',
    openGroup: (n: number) => (n > 0 ? `チャット（${n}）` : 'チャット'),
    monitorTitle: (label: string) => `💬 ${label} のチャット`,
    monitorDescription: '生徒どうしのやりとりを見守れます。不適切なメッセージは削除できます。',
    offNotice: 'チャットはオフです。生徒は送信できません。',
    prevGroup: '前のグループ',
    nextGroup: '次のグループ',
    deleteConfirm: (text: string) => ({
      title: 'このメッセージを削除しますか？',
      description: `「${text}」\n生徒の画面では「先生がこのメッセージを削除しました」と表示されます。`,
      confirmLabel: '削除する',
    }),
  },

  qr: {
    title: '📱 カメラで読み取って入室しよう！',
    projection: '全画面で表示',
    exitProjection: '全画面を終了',
    copy: 'URLをコピー',
    close: '閉じる',
  },

  terminal: {
    notHostTitle: 'この部屋の先生用画面を開けません',
    notHostBody:
      'この端末（ブラウザ）では、この部屋の先生として操作できません。部屋を作成した端末で開いてください。',
    notFoundTitle: '部屋が見つかりません',
    notFoundBody:
      'サーバーが再起動された可能性があります。お手数ですが、もう一度部屋を作成してください。',
    closedTitle: 'この部屋は終了しました',
    closedBody: 'この部屋は閉じられました。',
    createNew: '新しい部屋を作成する',
    home: 'トップへもどる',
    closedToast: '部屋を閉じました',
  },
} as const;
