import type { GlyphName } from '@/components/icons/glyphs';
import { localized } from '@/lib/i18n';
import type { Choice, Role } from '@/types/protocol';
import { choiceCopyEn, recheckCopyEn, studentCopyEn } from './copy.en';

/** Student-facing copy, ported verbatim from the prototype's student.html. */
const ROLE_DONE_JA: Record<Role, string> = {
  teach: '教えた',
  learn: '教わった',
  share: '確認し合った',
};

const studentCopyJa = {
  login: {
    glyph: 'wave' as GlyphName,
    title: '授業に参加しよう',
    sub: '自分の名前（または出席番号＋名前）を入力してね',
    placeholder: '例：12 佐藤はな',
    submit: '入室する',
    emptyName: '名前を入力してください。',
    renameSubmit: 'この名前にする',
    renameCancel: 'もどる',
  },
  topBar: {
    question: 'いまの問題',
    nameSuffix: ' さん',
    waitingBadge: '待機中',
  },
  lobby: {
    title: '待機室に入りました',
    sub: ['先生が授業をスタートするまで、', 'このまま少し待っててね。'],
    counterBefore: '現在 ',
    counterAfter: ' 人が入室中',
    rename: '名前を変更する',
  },
  choose: {
    sub: ['問題を解いてみて、', '今の自分にいちばん近いものをえらんでね'],
    cancelRechoose: '変更しないでもどる',
  },
  wait: {
    sub: ['回答をおくりました！', 'みんなの回答がそろうまで待ってね。'],
    progressLabel: 'みんなの回答状況',
    progress: (answered: number, total: number) => `回答済み: ${answered} / ${total} 人`,
    myChoicePrefix: 'あなたの選択：',
    rechoose: '選択を変更する',
    note: '先生がマッチングすると、自動でペアが表示されるよ',
  },
  match: {
    heading: (title: string) => `${title} のペア`,
    group: 'グループ',
    classWide: 'クラス全体',
    headlineAllHelp: 'みんなで先生と一緒に確認しよう！',
    headlineTeach: '教えてあげよう！',
    headlineLearn: '教えてもらおう！',
    headlineShare: '解き方を確認し合おう！',
    nameSuffix: ' さん',
    noPartners: '先生に声をかけてね',
    done: '教え合い完了！',
    doneMessage: '完了を先生に伝えたよ！',
    doneSub: '次の問題まで待ってね',
    // New (not in the prototype): 教え合い完了 needs everyone in the group (SPEC.md §5.6).
    check: {
      progress: (checked: number, total: number) => `完了チェック ${checked} / ${total}人`,
      progressShort: (checked: number, total: number) => `${checked} / ${total}人`,
      waiting: 'チェックしたよ！',
      waitingSub: (left: number) => `あと${left}人がおしたら、グループみんなで完了！`,
      undo: 'チェックを取り消す',
      partnerChecked: 'チェック済み',
      partnerPending: 'まだ',
      classProgress: (checked: number, total: number) =>
        `クラスのみんな：${checked} / ${total}人が完了`,
    },
    findOpen: '相手をさがす',
    findOpenSub: '目印を画面いっぱいに出して見せ合おう',
    partnerRole: {
      teachMine: 'いっしょに教える人',
      teach: '教えてくれる人',
      learnMine: 'いっしょに教わる人',
      learn: '教えてあげる人',
      share: 'いっしょに確認する人',
    },
  },
  // New (not in the prototype): 先生をよぶ, shared by the whole group.
  call: {
    button: '先生をよぶ',
    buttonSub: 'こまったら、先生に来てもらおう',
    calling: '先生をよんでいます',
    callingSub: '先生が来るまで、みんなで考えてみよう',
    orderSuffix: (_n: number) => '番目',
    orderAria: (n: number) => `先生が回る順番：${n}番目`,
    next: '次に先生が来てくれるよ',
    waiting: (ahead: number) => `前に${ahead}グループ待っているよ`,
    cancel: '取り消す',
    cancelAria: '先生をよぶのを取り消す',
  },
  // New: おたすけ隊をよぶ — a group still working asks a classmate who has finished.
  peer: {
    button: 'おたすけ隊をよぶ',
    buttonSub: (n: number) =>
      n > 0 ? `いま待機中のおたすけ隊：${n}人` : 'いま待機中の人はいないけど、よんでおけるよ',
    searching: 'おたすけ隊に声をかけています',
    searchingSub: '返事を待っているよ。少しだけ待ってね',
    waiting: 'いま手があいているおたすけ隊がいません',
    waitingSub: '手があいた人がいたら、すぐに声をかけるね',
    waitingTeacher: 'こまったら「先生をよぶ」もできるよ',
    coming: (name: string) => `${name}さんが来てくれるよ！`,
    comingSub: '手をふって、場所を知らせよう',
    cancel: '取り消す',
    cancelAria: 'おたすけ隊をよぶのを取り消す',
    thanks: 'ありがとう',
    thanksAria: 'おたすけを終わりにする（ありがとう）',
  },
  // New: おたすけ隊 — a student whose group is done helps another group (and loops).
  squad: {
    inviteTitle: 'おたすけ隊になる？',
    inviteSub: 'まだ考え中のグループに、教えに行けるよ',
    join: 'おたすけ隊になる',
    missed: 'さっきの声かけは時間切れになったよ。もう一度なる？',
    standbyTitle: 'おたすけ隊で待機中',
    standbySub: '声がかかったら、ここで知らせるね',
    leave: 'やめる',
    leaveAria: 'おたすけ隊をやめる',
    helpedSoFar: (n: number) => `これまで ${n}回 おたすけしたよ`,
    offerEyebrow: 'おたすけの声がかかったよ！',
    offerBody: 'このグループが、きみの助けを待っているよ',
    accept: '行く！',
    decline: '今はむり',
    secondsLeft: (s: number) => `のこり ${s}秒`,
    secondsAria: (s: number) => `返事の時間はのこり${s}秒`,
    visitEyebrow: 'おたすけ中',
    visitTitle: (groupNo: number) => `グループ ${groupNo} をおたすけ中`,
    visitTip: '答えを言うより、ヒントを出してあげよう',
    visitMembers: 'グループの人',
    finish: 'おたすけ完了',
    finishSub: '終わったらおしてね。次の声かけを待つよ',
    chatLabel: (groupNo: number) => `グループ${groupNo}・おたすけ`,
  },
  // New: もう一回チェック (after the group finished teaching).
  recheck: {
    title: '教え合いのあと、どうなった？',
    sub: '今の自分にいちばん近いものをえらんでね',
    thanks: 'ありがとう！先生に伝えたよ',
    yours: 'あなたの答え：',
    change: '答えを変更する',
    cancelChange: '変更しないでもどる',
    groupLabel: '教え合いのあとの理解度',
    finalEyebrow: '最後の問題',
    finalSub: (title: string) => `「${title}」`,
  },
  find: {
    title: (label: string) => `目印は「${label}」`,
    body: '同じ色・同じ文字の画面を見せ合って、相手を見つけよう！',
    partnersLabel: 'いっしょの人',
    close: '見つけた！',
  },
  timer: {
    remaining: 'のこり',
    timeUp: '時間です！',
    timeUpSub: '先生の合図を待ってね',
    aria: (clock: string) => `教え合いの残り時間 ${clock}`,
  },
  record: {
    title: '今日のふりかえり',
    empty: '今日はまだ回答した問題がありません。',
    line: (groupNo: number, names: string[], role: Role) =>
      `グループ${groupNo}・${names.map((n) => `${n}さん`).join('・')}と${ROLE_DONE_JA[role]}`,
    classWide: 'みんなで先生と確認した',
    alone: 'ペアなし',
    after: '教え合いのあと',
    save: '画像で保存',
    saveSub: '写真アプリに保存して、あとで見返せます',
    saving: '画像をつくっています…',
    saved: 'ふりかえりを保存しました',
    failed: '保存できませんでした。もう一度お試しください。',
    imageTitle: '今日のふりかえり',
    imageFooter: 'おつかれさまでした！よくがんばったね。',
  },
  noMatch: {
    glyph: 'hourglass' as GlyphName,
    title: 'ペア発表中',
    sub: ['今回の問題には回答がなかったので、ペアはありません。', '次の問題から参加しよう！'],
  },
  ended: {
    glyph: 'party' as GlyphName,
    title: '今日の授業はおしまい！',
    sub: ['おつかれさまでした！', 'よくがんばったね。'],
    note: '先生が新しい授業を始めると、自動で待機室にもどります。',
    rename: '名前を変えて入り直す',
    helped: (n: number) => `おたすけ ${n}回`,
    helpedSub: (n: number) =>
      n === 1
        ? '友だちのグループを助けたね。ありがとう！'
        : `${n}つのグループを助けたね。ありがとう！`,
  },
  terminal: {
    closedTitle: 'この部屋は終了しました',
    closedBody: '先生が部屋を閉じました。参加してくれてありがとう！',
    removedTitle: '部屋から退出しました',
    removedBody:
      '先生がこの部屋の参加者リストからあなたを外しました。もう一度参加するときは、下のボタンから入り直してね。',
    notFoundTitle: '部屋が見つかりません',
    notFoundBody:
      '部屋番号がちがうか、部屋が終了した可能性があります（サーバーが再起動された可能性もあります）。先生に部屋番号を確認してね。',
    rejectedTitle: '入室できませんでした',
    rejoin: 'もう一度参加する',
    otherRoom: '別の部屋に参加する',
    home: 'トップへもどる',
  },
  renamed: '名前を変更しました',
  misc: {
    room: (code: string) => `部屋 ${code}`,
    loading: '読み込み中...',
    choices: '理解度',
    who: (name: string) => `${name} さん`,
    imageName: (date: string, code: string) => `TeachLoop_ふりかえり_${date}_${code}.png`,
  },
  sound: {
    on: '効果音：オン（タップでオフ）',
    off: '効果音：オフ（タップでオン）',
    offByTeacher: '先生が効果音をオフにしています',
  },
};

export type StudentCopy = typeof studentCopyJa;
export const studentCopy = localized({ ja: studentCopyJa, en: studentCopyEn });

export interface ChoiceCopy {
  label: string;
  sub: string;
  /** Shown after answering: 「あなたの選択：…」 */
  selected: string;
}

const choiceCopyJa: Record<Choice, ChoiceCopy> = {
  ok: {
    label: 'わかった！',
    sub: '教えられるよ',
    selected: 'わかった！（教えられる）',
  },
  unsure: {
    label: 'だいたいOK',
    sub: '解けたけど確認したい',
    selected: 'だいたいOK（確認したい）',
  },
  help: {
    label: '教えてほしい！',
    sub: 'いっしょに考えたい',
    selected: '教えてほしい！',
  },
};

/** もう一回チェック: the same three characters, worded for "after teaching". */
export type RecheckCopy = Record<Choice, { label: string; sub: string }>;

const recheckCopyJa: RecheckCopy = {
  ok: { label: 'わかった！', sub: 'もう自分で解けそう' },
  unsure: { label: 'だいたいOK', sub: 'もう少し練習したい' },
  help: { label: 'まだむずかしい', sub: 'もう一度教えてほしい' },
};

export const choiceCopy = localized({ ja: choiceCopyJa, en: choiceCopyEn });
export const recheckCopy = localized({ ja: recheckCopyJa, en: recheckCopyEn });
