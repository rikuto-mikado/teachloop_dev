import type { GlyphName } from '@/components/icons/glyphs';
import { localized } from '@/lib/i18n';
import type { Status } from '@/types/protocol';
import { hostCopyEn, statusLabelEn, statusShortEn } from './copy.en';

/** Host-facing copy, ported from the prototype's teacher.html (deviations: CLAUDE.md §5.6). */
export const statusGlyph: Record<Status, GlyphName> = {
  WAITING: 'hourglass',
  ANSWERING: 'pencil',
  MATCHED: 'pair',
  ENDED: 'flag',
};

/** Short status for narrow screens. */
const statusShortJa: Record<Status, string> = {
  WAITING: '待機中',
  ANSWERING: '回答受付中',
  MATCHED: '教え合い中',
  ENDED: '授業終了',
};

const statusLabelJa: Record<Status, string> = {
  WAITING: '待機中（入室受付）',
  ANSWERING: '回答受付中',
  MATCHED: '教え合い中',
  ENDED: '授業終了',
};

export interface GroupSizeOption {
  value: number | null;
  label: string;
  title?: string;
}

const hostCopyJa = {
  headerTitle: (status: Status, title: string) =>
    `${status === 'WAITING' ? '授業前' : title}（先生用）`,
  roomCodeLabel: '部屋番号',
  privacyOff: '生徒名を隠す（プロジェクター投影用）',
  privacyOn: '生徒名を表示する',
  showQr: 'QRコード表示',
  copyInvite: '招待URLをコピー',
  copied: '生徒用URLをコピーしました！',
  copyFailed: 'コピーできませんでした。URLを長押し（右クリック）してコピーしてください。',
  lock: '入室を締め切る',
  unlock: '締め切りを解除する',
  lockedBadge: '締め切り中',
  /** In class, the header's ⋯ menu holds what the second row shows in the lobby. */
  classMenu: {
    end: '授業を終了する',
    reset: '待機室（最初）にリセット',
  },
  lockedToast: '入室を締め切りました。参加済みの生徒は再接続できます。',
  unlockedToast: '入室の受付を再開しました。',
  participants: (count: number, max: number) => `${count} / ${max}人`,
  participantsShort: (count: number) => `${count}人`,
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
    start: '授業スタート（第1問を開始）',
    match: 'マッチング開始！',
    next: '次の問題へ進む',
    rematch: '組み直す',
    reset: '待機室（最初）にリセット',
    end: '授業を終了する',
    hintWaiting: (n: number) => `現在 ${n} 人が入室しています。`,
    hintAnsweringEmpty: '回答が届くとマッチングできるようになります。',
    hintAnswering: (answered: number, joined: number) =>
      `回答済み ${answered} / ${joined} 人。そろったらマッチングしましょう。`,
    hintMatched: '教え合いが終わったら次の問題へ進みましょう。',
    hintEnded: '次の授業を始めるときにリセットしてください。',
  },

  /** In class (ANSWERING / MATCHED): the compact bar, the next-question dialog, the dock. */
  classBar: {
    answered: '回答済み',
    done: '教え合い完了',
    groupsUnit: 'グループ',
    peopleUnit: '人',
    answeredAria: (answered: number, joined: number) => `回答済み ${answered} / ${joined}人`,
    doneAria: (done: number, total: number) => `教え合い完了 ${done} / ${total}グループ`,
    recheck: (answered: number, asked: number) => `もう一回チェック ${answered} / ${asked}人`,
    next: '次の問題へ',
    nextPreview: (title: string) => `次の問題：${title}`,
    readyAll: 'すべてのグループが教え合いを終えました。次の問題へ進みましょう。',
    readyMost: (done: number, total: number) =>
      `${total}グループ中${done}グループが終わりました。そろそろ次の問題へ。`,
    readyTime: '時間になりました。次の問題へ進めます。',
    nextTitle: (n: number) => `次の問題（第${n}問）`,
    nextDescription: 'はじめると、生徒の画面がいっせいに次の問題に切り替わります。',
    startNext: (n: number) => `第${n}問をはじめる`,
    or: 'または',
    endInstead: 'ここで授業を終了して、まとめを見る',
    answers: '回答の内訳',
    answersAria: '回答の内訳を開く',
    timerAria: (clock: string) => `教え合いタイマー：残り ${clock}（操作を開く）`,
    timerIdleAria: '教え合いタイマー（開始する）',
    timerUp: '時間',
    timer: 'タイマー',
    doneShort: '完了',
    callsShort: '呼び出し',
    callsOff: 'オフ',
    callsOffAria: '「先生をよぶ」はオフです（一覧へ）',
    callsAria: (n: number) => (n === 0 ? '呼び出しはありません' : `呼び出し ${n}件（一覧へ）`),
    question: (n: number) => `第${n}問`,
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
    rematchWithRecheck: {
      title: 'ペア・グループを組み直しますか？（教え合い完了の記録もリセットされます）',
      description: '「もう一回チェック」の回答もリセットされます。',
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
    title: '待機室',
    countSuffix: '人が入室中',
    countOf: (max: number) => `/ ${max}人が入室中`,
    joinAt: (host: string) => `${host}/join`,
    empty: 'まだ誰も入室していません',
    hint: '生徒にURLかQRコードで入室してもらい、そろったら「授業スタート」を押してください。',
    howToJoin: '参加方法',
    joinVia: (host: string) => `${host}/join を開いて番号を入力（QRなら読み取るだけ）`,
    emptyShort: 'まだ誰も入室していません。QRコードを映して入室してもらいましょう。',
    manage: '管理',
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
    segOk: 'わかった',
    segUnsure: 'だいたい',
    segHelp: '教えて',
    segNone: (n: number) => `未回答 ${n}人`,
    boxOk: (n: number) => `わかった（教えられる）：${n}人`,
    boxUnsure: (n: number) => `だいたいOK・確認したい：${n}人`,
    boxHelp: (n: number) => `教えてほしい：${n}人`,
    boxNone: (n: number) => `考え中・未回答：${n}人`,
    none: 'なし',
    noneShort: '考え中・未回答',
  },

  groups: {
    title: 'ペア・グループ一覧',
    progress: (done: number, total: number) => `教え合い完了：${done} / ${total} グループ`,
    group: (n: number) => `グループ ${n}`,
    allHelp: '全員で先生と確認',
    done: '完了',
    // 教え合い完了 needs everyone: partial progress (e.g. 1/2) until the group is done.
    checked: (checked: number, total: number) => `${checked}/${total}`,
    checkedAria: (checked: number, total: number) => `完了チェック ${checked} / ${total}人`,
    memberChecked: '完了チェック済み',
    roles: { teach: '教える', learn: '教わる', share: '確認し合う' },
    count: (groups: number, people: number) => `${groups}グループ・${people}人`,
    groupWord: 'グループ',
    chatAria: (label: string, n: number) =>
      n > 0 ? `${label}のチャットを開く（${n}件）` : `${label}のチャットを開く`,
    details: (label: string) => `${label}のメンバーを表示`,
  },

  summary: {
    title: '今日の授業のまとめ',
    joined: '参加人数',
    rounds: '実施した問題数',
    okRate: '平均「わかった」率',
    columns: ['問題', '回答', 'わかった', 'だいたい', '教えて', '教え合い完了'],
    answeredSuffix: '人',
    empty: '記録された回答はありません',
    studentsTitle: '生徒ごとの回答',
    studentsNote: '各問題で生徒がえらんだ理解度です（－は未回答）。',
    studentColumn: '名前',
    /** The per-student table opens with names hidden (the summary is often projected). */
    showNames: '名前を表示',
    showNamesHint: '生徒の名前を表示します（印刷・CSVにはいつも名前が入ります）',
    namesHiddenByPrivacy: '投影モード中は名前を隠しています',
    nameHidden: '名前（非表示）',
    choiceLabel: { ok: 'わかった', unsure: 'だいたい', help: '教えて' },
    noAnswer: '－',
    download: 'CSVでダウンロード',
    downloadHint: 'Excel・スプレッドシートで開けます',
    print: '印刷・PDFで保存',
    downloaded: 'まとめをダウンロードしました',
    printTitle: (date: string) => `TeachLoop 授業のまとめ（${date}）`,
    recheckKpi: '理解が深まった',
    recheckKpiValue: (improved: number, could: number) => `${improved} / ${could}人`,
    recheckNote:
      '「理解が深まった」は、もう一回チェックに答えた生徒のうち、最初に「わかった」以外をえらんだ人の中で、教え合いのあとに理解度が上がった人数です。',
    recheckColumn: '教え合いのあと',
    recheckCellAria: (improved: number, could: number, answered: number) =>
      `${answered}人がもう一回チェックに答え、最初に「わかった」以外だった${could}人のうち${improved}人の理解度が上がりました`,
    recheckCellSub: (answered: number) => `チェック ${answered}人`,
    recheckArrowNote: '矢印の先は、教え合いのあとの「もう一回チェック」の答えです。',
    recheckLabel: { ok: 'わかった', unsure: 'だいたい', help: 'まだ' },
    openRecheck: (title: string, answered: number, asked: number) =>
      `最後の問題「${title}」のもう一回チェックを受付中：${answered} / ${asked}人`,
    openRecheckSub:
      '授業が終わったあとも、生徒は自分の画面で答えられます。まとめは自動で更新されます。',
  },

  plan: {
    title: '問題リスト',
    description:
      '授業で出す問題を前もって入れておくと、「次の問題」に自動で入ります。授業中もいつでも追加・並べ替えできます。',
    open: '問題リスト',
    edit: '編集',
    fill: '問題を入れる',
    more: (n: number) => `ほか ${n} 問`,
    countBadge: (left: number, total: number) =>
      total === 0
        ? '未設定'
        : left === 0
          ? `${total}問・すべて出題済み`
          : `残り ${left} / ${total}問`,
    emptySettings: 'まだ問題が入っていません。授業の前にまとめて入れておけます。',
    addPlaceholder: '問題名を入力して Enter',
    pasteHint: '複数行をまとめて貼り付けると、1行ずつ追加されます',
    add: '追加',
    itemLabel: (n: number) => `${n}`,
    used: (round: number) => `第${round}問で出題済み`,
    moveUp: '上へ移動',
    moveDown: '下へ移動',
    remove: '削除',
    save: (n: number) => (n === 0 ? 'リストを空にして保存' : `${n}問を保存`),
    cancel: 'キャンセル',
    saved: '問題リストを保存しました',
    full: (max: number) => `問題リストは${max}問までです`,
    added: (n: number) => `${n}問を追加しました`,
    addedCapped: (n: number, max: number) =>
      `${n}問を追加しました。リストは${max}問までなので、残りは入りませんでした`,
    discardConfirm: {
      title: '変更を保存せずに閉じますか？',
      description: '問題リストに加えた変更は失われます。',
      confirmLabel: '保存せずに閉じる',
    },
    empty: '問題を入力して Enter で追加できます',
    suggestionLabel: '問題リストから：',
    linked: '問題リストの問題',
  },

  timer: {
    label: '教え合いタイマー',
    description:
      'マッチングすると自動でカウントダウンが始まり、先生と生徒の画面に残り時間が表示されます。授業中に手動で始めることもできます。',
    duration: '時間',
    presets: [60, 120, 180, 300, 600] as readonly number[],
    start: (d: string) => `${d}のタイマーを開始`,
    startShort: '開始',
    extend: '1分のばす',
    stop: '停止',
    remaining: 'のこり',
    timeUp: '時間です',
    autoNext: 'マッチングのたびに自動で開始',
    settingsSaved: 'タイマーの設定を変更しました',
    stopped: 'タイマーを止めました',
    ariaRemaining: (clock: string) => `残り時間 ${clock}`,
  },

  groupOptions: {
    title: 'グループの設定',
    summary: (size: string, chat: boolean) => `${size}・チャット${chat ? 'オン' : 'オフ'}`,
    sizeNote: '「組み直す」で反映されます',
    avoidNote: '「組み直す」で反映されます',
    chatNote: 'グループのメンバーどうしで話せます',
    squadNote: '完了した生徒が、考え中のグループを助けに行けます',
  },

  groupSize: {
    label: 'グループの人数',
    description:
      'おまかせは今まで通り、2〜3人のペア・小グループです。人数を選ぶと、教えられる人が各グループに入るようにそろえて分けます。',
    options: [
      { value: null, label: 'おまかせ', title: '2〜3人のペア・小グループ（おすすめ）' },
      { value: 3, label: '3人' },
      { value: 4, label: '4人' },
      { value: 5, label: '5人' },
      { value: 6, label: '6人' },
    ] as readonly GroupSizeOption[],
    short: (size: number | null) => (size === null ? 'おまかせ' : `${size}人`),
    applyOnRematch: 'グループの人数を変更しました。「組み直す」で反映されます',
  },

  settings: {
    title: '授業の設定',
    more: 'くわしい説明',
    chatOn: '教え合いのあいだ、グループで話せる',
    chatOff: '使わない',
    timerOn: (d: string) => `マッチングで自動スタート・${d}`,
    timerOnShort: 'マッチングで自動開始',
    timerOff: '手動で開始（自動では始めない）',
    sizeAuto: '2〜3人のペア・小グループ',
    sizeFixed: (n: number) => `${n}人ずつのグループ`,
    recheckOn: '教え合いのあとに、もう一度聞く',
    recheckOff: '使わない',
    avoidRepeatOn: '前に組んだ相手と、なるべく別にする',
    avoidRepeatOff: '使わない（毎回ランダム）',
    soundOn: '生徒のスマホで鳴らす',
    soundOff: '鳴らさない',
    helpCallOn: '生徒がボタンで先生をよべる',
    helpCallOff: '使わない（手をあげてもらう）',
    squadOn: '完了した生徒が、考え中のグループを助ける',
    squadOff: '使わない',
    planNext: (title: string) => `次：${title}`,
    planEmpty: '授業の前にまとめて入れておけます',
    planDone: 'すべて出題済み',
  },

  recheck: {
    label: 'もう一回チェック',
    description:
      '「教え合い完了」を押したグループに「教え合いのあと、どうなった？」ともう一度聞きます。教わった生徒の理解がどう変わったかが、グループ一覧と授業のまとめに表示されます。授業に合わないときはオフのままで大丈夫です。',
    on: 'もう一回チェックをオンにしました',
    off: 'もう一回チェックをオフにしました',
    progress: (answered: number, asked: number) => `もう一回チェック：${answered} / ${asked}人`,
    progressAria: (answered: number, asked: number) =>
      `教え合いが終わった${asked}人のうち、${answered}人がもう一回チェックに答えました`,
    member: (label: string) => `もう一回チェック：${label}`,
    pending: 'まだ答えていません',
    labels: { ok: 'わかった！', unsure: 'だいたいOK', help: 'まだむずかしい' },
  },

  avoidRepeat: {
    label: '同じペアをさける',
    short: '同じペアをさける',
    description:
      'これまでの問題で組んだ相手とは、なるべく別の人と組むようにします。教える・教わるの決め方やグループの人数は変わりません。人数が少ないときは、同じ相手になることもあります。',
    on: '「同じペアをさける」をオンにしました',
    off: '「同じペアをさける」をオフにしました',
    applyOnRematch: '「同じペアをさける」を変更しました。「組み直す」で反映されます',
  },

  helpCall: {
    label: '先生をよぶ',
    description:
      '教え合いのあいだ、生徒が「先生をよぶ」ボタンで先生をよべます。よばれた順に一覧に並びます。オフにすると生徒の画面からボタンが消えます。授業中も、呼び出し一覧のスイッチでいつでも切り替えられます。',
    on: '「先生をよぶ」をオンにしました',
    off: '「先生をよぶ」をオフにしました',
    switchAria: '「先生をよぶ」を使う',
    offConfirm: (n: number) => ({
      title: '「先生をよぶ」をオフにしますか？',
      description: `いま待っている${n}件の呼び出しは閉じられます。`,
      confirmLabel: 'オフにする',
    }),
  },

  squad: {
    label: 'おたすけ隊',
    description:
      '「教え合い完了」したグループの生徒が「おたすけ隊」になって、まだ考え中のグループを助けに行けます。考え中のグループが「おたすけ隊をよぶ」を押すと、待機中の1人に声がかかります。断られたり15秒返事がなかったりすると、次の人に回ります。1つのグループに行くのは1人まで。助けに行っても、元のグループのメンバーのままです。',
    on: 'おたすけ隊をオンにしました',
    off: 'おたすけ隊をオフにしました',
    offConfirm: (n: number) => ({
      title: 'おたすけ隊をオフにしますか？',
      description: `いまの声かけ・おたすけ（${n}件）は、すべて終わりになります。`,
      confirmLabel: 'オフにする',
    }),
    title: 'おたすけ隊',
    standby: '待機',
    helping: 'おたすけ中',
    searching: 'さがし中',
    countUnit: '人',
    summaryAria: (standby: number, helping: number, searching: number) =>
      `おたすけ隊：待機 ${standby}人、おたすけ中 ${helping}件、さがし中 ${searching}件（くわしく見る）`,
    detailsTitle: 'おたすけ隊のようす',
    detailsHint: 'おたすけ隊は、元のグループのメンバーのままです',
    assignments: 'おたすけ中',
    requests: '助けを待っているグループ',
    standbyList: '待機中',
    noneYet: 'まだ誰もいません',
    idle: '完了したグループの生徒が、ここに加わります',
    status: { searching: '声かけ中', waiting: '空き待ち', helping: 'おたすけ中' },
    badgeAria: (label: string, status: string) => `${label}：おたすけ隊 ${status}（くわしく見る）`,
    badgeHelperAfter: 'さんが来ています',
    badgeSearching: '待機中のおたすけ隊に声をかけています',
    badgeWaiting: '手があいたおたすけ隊に、すぐ声をかけます',
    since: (ms: number) => (ms < 60_000 ? 'たった今から' : `${Math.floor(ms / 60_000)}分前から`),
    asked: (ms: number) => (ms < 60_000 ? 'たった今' : `${Math.floor(ms / 60_000)}分前`),
    memberStandby: 'おたすけ隊・待機中',
    memberOffered: 'おたすけ隊・声かけ中',
    memberHelping: (n: number) => `グループ${n}をおたすけ中`,
    callAssisted: 'おたすけ中',
    callAssistedAria: (name: string) => `${name}さん（おたすけ隊）が来ています`,
  },

  helpCalls: {
    title: '先生をよんでいます',
    offTitle: '呼び出しはオフです',
    offSub: 'オンにすると、生徒の呼び出しがここに届きます',
    offShort: 'オフ・オンにするとここに届きます',
    count: (n: number) => (n === 1 ? '1グループ' : `${n}グループ・よばれた順`),
    resolve: '対応した',
    resolveAria: (label: string) => `${label}の呼び出しを対応済みにする`,
    jump: (label: string) => `${label}のカードを表示`,
    badge: '先生をよんでいます',
    nextTag: 'つぎはここ',
    queueTitle: '先生をよぶ',
    orderHint: 'よばれた順に回りましょう',
    idleHint: 'よばれた順にここに並びます',
    countUnit: '件',
    countAria: (n: number) => `呼び出し ${n}件`,
    empty: '呼び出しはありません',
    emptySub: '生徒が「先生をよぶ」を押すと、よばれた順にここに並びます。',
    order: (n: number) => `${n}番目`,
    moreTitle: 'このあと回るグループ',
    moreAria: (n: number) => `ほかに${n}グループが待っています（一覧を開く）`,
    nextUp: 'このあと',
    queueAria: (labels: string[]) =>
      `ほかに待っているグループ（よばれた順）：${labels.join('、')}（一覧を開く）`,
    moreRow: (n: number) => `ほかに ${n} グループ`,
    moreRowSub: 'よばれた順に見る',
    cardBadge: 'よんでいます',
    waited: (ms: number) => (ms < 60_000 ? 'たった今' : `${Math.floor(ms / 60_000)}分待ち`),
    documentTitle: '【よばれています】',
  },

  sound: {
    label: '生徒の端末の効果音',
    description:
      'マッチングのときや時間になったときなどに、生徒のスマホで小さな効果音が鳴ります。生徒は自分の端末でもオフにできます。',
    on: '生徒の端末の効果音をオンにしました',
    off: '生徒の端末の効果音をオフにしました',
    deviceOn: 'この端末の効果音：オン',
    deviceOff: 'この端末の効果音：オフ',
  },

  marks: {
    hint: '生徒の画面にも同じ色と文字が大きく表示されます',
  },

  demo: {
    banner: 'デモモード',
    bannerShort: '架空の生徒30人が自動で動きます。',
    pill: 'デモ',
    fixed: 'デモ用の問題',
    fixedNote: 'デモでは問題は固定です。そのまま進めてみましょう。',
    finish: '授業を終了してまとめを見る',
    /** Phone dock: room for two buttons side by side. */
    finishShort: '授業を終了',
    lastHint: 'デモの問題はここまでです。授業を終了して、まとめを見てみましょう。',
    planLocked: 'デモでは変更できません',
    bannerBody:
      '架空の生徒30人が、参加・回答・教え合いからおたすけ隊まで自動で動きます。スマホでQRコードを読み取れば、あなたも生徒として参加できます。',
    end: 'デモを終了',
    endConfirm: {
      title: 'デモを終了しますか？',
      description: 'デモ用の部屋を閉じて、トップにもどります。',
      confirmLabel: 'デモを終了',
    },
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
    description:
      'ペア・グループのメンバーどうしで、教え合いのあいだだけ話せます。先生はすべてのチャットを見守れて、メッセージの削除もできます。',
    shortLabel: 'チャット',
    on: 'グループチャットをオンにしました',
    off: 'グループチャットをオフにしました',
    openGroup: (n: number) => (n > 0 ? `チャット（${n}）` : 'チャット'),
    monitorTitle: (label: string) => `${label} のチャット`,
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
    title: 'カメラで読み取って入室しよう！',
    projection: '全画面で表示',
    exitProjection: '全画面を終了',
    copy: 'URLをコピー',
    close: '閉じる',
  },

  misc: {
    closeRoom: '部屋を閉じる',
    joinAsStudent: '生徒として参加する',
    participantsAria: (count: number, max: number) => `参加者 ${count}人（上限${max}人）を表示`,
    segmentsAria: (parts: { key: string; count: number }[]) =>
      parts.map((p) => `${p.key}: ${p.count}人`).join('、'),
    peopleUnit: '人',
    noAnswerAria: '未回答',
    members: 'メンバー',
    joinedStudents: '入室している生徒',
    planItemAria: (n: number) => `${n}番目の問題`,
    questionN: (n: number) => `第${n}問`,
    orderSuffix: (_n: number) => '番目',
    csvName: (date: string, code: string) => `TeachLoop_まとめ_${date}_${code}.csv`,
  },

  csv: {
    title: 'TeachLoop 授業のまとめ',
    date: '日付',
    roomCode: '部屋番号',
    joined: '参加人数',
    rounds: '実施した問題数',
    columns: ['問題', '回答人数', 'わかった', 'だいたいOK', '教えて', 'わかった率', '教え合い完了'],
    recheckColumns: ['もう一回チェック回答', '理解が深まった（わかった以外の人のうち）'],
    name: '名前',
    choice: { ok: 'わかった', unsure: 'だいたいOK', help: '教えて' },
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
};

export type HostCopy = typeof hostCopyJa;

export const hostCopy = localized({ ja: hostCopyJa, en: hostCopyEn });
export const statusShort = localized({ ja: statusShortJa, en: statusShortEn });
export const statusLabel = localized({ ja: statusLabelJa, en: statusLabelEn });
