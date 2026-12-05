import type { GlyphName } from '@/components/icons/glyphs';
import { localized } from '@/lib/i18n';
import { MAX_PARTICIPANTS } from '@/types/protocol';
import { guideCopyEn } from './copy.en';
import type { ShotName } from './shots';

/**
 * The visual guide (public page + A4 PDF). Japanese is the source; `copy.en.ts` mirrors
 * it block by block (same chapters, figures and callouts — checked by `GuidePage.test.tsx`).
 */

/** A screenshot. `pins`: numbered callouts, placed where the element was on screen. */
export interface GuideFigure {
  shot: ShotName;
  caption: string;
  pins?: readonly { key: string; label: string }[];
}

export type GuideBlock =
  | { kind: 'p'; text: string }
  | { kind: 'steps'; items: readonly { title: string; body: string }[] }
  | { kind: 'figure'; figure: GuideFigure }
  /** Side by side (phones, or a phone and a laptop); stacks on narrow screens. */
  | { kind: 'row'; figures: readonly GuideFigure[] }
  | { kind: 'tip'; tone: 'tip' | 'note'; title: string; body: string }
  | { kind: 'cards'; items: readonly { glyph: GlyphName; title: string; body: string }[] }
  | { kind: 'faq'; items: readonly { q: string; a: string }[] };

export interface GuideChapter {
  id: string;
  kicker: string;
  title: string;
  /** Optional: a chapter whose heading says it all (Q&A) goes straight to its blocks. */
  lead?: string;
  blocks: readonly GuideBlock[];
}

const chaptersJa: readonly GuideChapter[] = [
  {
    id: 'overview',
    kicker: 'はじめに',
    title: 'TeachLoop でできること',
    lead: '生徒はワンタップで理解度を送るだけ。先生の画面にクラスの様子が集まり、「わかった」生徒と「教えて」の生徒で、教え合いのグループを一瞬でつくれます。',
    blocks: [
      {
        kind: 'cards',
        items: [
          {
            glyph: 'tap',
            title: '1. えらぶ',
            body: '問題を解いたら「わかった！」「だいたいOK」「教えて」から、今の自分に近いものをタップ。',
          },
          {
            glyph: 'pair',
            title: '2. 教え合う',
            body: '「マッチング開始！」で、教えられる人と教わりたい人のペア・グループが自動でできます。',
          },
          {
            glyph: 'recheck',
            title: '3. たしかめる',
            body: '教え合いのあとに「もう一回チェック」。どれだけ理解が深まったかが、その場でわかります。',
          },
        ],
      },
      {
        kind: 'cards',
        items: [
          {
            glyph: 'door',
            title: 'アカウント登録なし',
            body: 'ログインもメールアドレスも不要。部屋を作れば、すぐに授業で使えます。',
          },
          {
            glyph: 'phoneQr',
            title: 'インストール不要',
            body: 'スマホ・タブレット・Chromebook・パソコンのブラウザで、QRコードを読み取るだけ。',
          },
          {
            glyph: 'people',
            title: `1部屋 ${MAX_PARTICIPANTS}人まで`,
            body: '1クラスがまるごと入ります。50人が同時に押しても、画面はすぐに追いつきます。',
          },
          {
            glyph: 'lock',
            title: '授業が終われば消える',
            body: '記録はサーバーのメモリにだけ置かれ、部屋を閉じるか12時間たつと自動で消えます。',
          },
        ],
      },
    ],
  },
  {
    id: 'prepare',
    kicker: '先生：授業の準備',
    title: '部屋をつくって、設定を決める',
    lead: 'トップページから部屋を作ると、6桁の部屋番号とQRコードが発行されます。生徒がそろうまでの「待機室」で、授業の設定を決めておきましょう。',
    blocks: [
      {
        kind: 'figure',
        figure: {
          shot: 'landing',
          caption: 'トップページ。先生は「部屋を作成する」、生徒は「部屋に参加する」から始めます。',
          pins: [
            { key: 'create', label: '部屋を作成する（先生）' },
            { key: 'join', label: '部屋に参加する（生徒）' },
            { key: 'demo', label: 'デモで試してみる：架空の生徒30人と1人で体験' },
          ],
        },
      },
      {
        kind: 'figure',
        figure: {
          shot: 'lobby',
          caption:
            '待機室。入室した生徒の名前が並び、右側で授業の設定を切り替えられます。設定は授業中もいつでも変えられます。',
          pins: [
            { key: 'qr', label: 'QRコードを表示して、生徒に読み取ってもらう' },
            { key: 'people', label: '入室した人数（最大50人）' },
            { key: 'settings', label: '授業の設定：チャット・タイマー・もう一回チェック など' },
            { key: 'squad', label: 'おたすけ隊のオン・オフ' },
            { key: 'start', label: '最初の問題名を入れて「授業スタート」' },
          ],
        },
      },
      {
        kind: 'steps',
        items: [
          {
            title: 'グループチャット',
            body: '教え合いのあいだ、グループの中で文字で話せます。先生はどのグループの会話も見られて、不適切な投稿は削除できます。チャットは次の問題で消えます。',
          },
          {
            title: '教え合いタイマー',
            body: 'マッチングと同時に自動で始まるタイマー。生徒の画面にも残り時間が出ます。',
          },
          {
            title: 'もう一回チェック',
            body: '教え合いが終わった生徒に、もう一度理解度を聞きます。まとめに「理解が深まった」人数が出ます。',
          },
          {
            title: '先生をよぶ・おたすけ隊',
            body: '困ったグループが先生を呼んだり、先に終わった生徒に助けを求めたりできます（6章）。',
          },
          {
            title: 'グループの人数・同じペアをさける',
            body: 'おまかせ（2〜3人）か、3〜6人のグループ。前に組んだ相手となるべく別にすることもできます。',
          },
          {
            title: '問題リスト',
            body: 'その日の問題を先に登録しておけば、「次の問題へ」で順番に出せます。複数行をまとめて貼り付けられます。',
          },
        ],
      },
      {
        kind: 'row',
        figures: [
          {
            shot: 'picker',
            caption: '人数や時間は、タップしやすい選択パネルで選べます。',
            pins: [{ key: 'auto', label: 'おまかせ：2〜3人のペア・小グループ（おすすめ）' }],
          },
          {
            shot: 'qr',
            caption: 'QRコードは全画面でプロジェクターに映せます。',
            pins: [{ key: 'full', label: '全画面で表示' }],
          },
        ],
      },
    ],
  },
  {
    id: 'join',
    kicker: '生徒：参加',
    title: 'QRコードか部屋番号で入室',
    lead: '生徒はカメラでQRコードを読み取るか、トップの「部屋に参加する」で6桁の番号を入れます。名前を入れたら、先生が授業を始めるまで待機室で待ちます。',
    blocks: [
      {
        kind: 'row',
        figures: [
          {
            shot: 'join',
            caption: '部屋番号の入力。QRコードの読み取りもここから。',
            pins: [
              { key: 'code', label: '6桁の部屋番号' },
              { key: 'scan', label: 'QRコードを読み取る' },
            ],
          },
          {
            shot: 'name',
            caption: '名前（または出席番号＋名前）を入れて入室。',
            pins: [{ key: 'name', label: '名前は20文字まで' }],
          },
          {
            shot: 'student-lobby',
            caption: '待機室。先生がスタートすると自動で切り替わります。',
          },
        ],
      },
      {
        kind: 'tip',
        tone: 'tip',
        title: 'うっかり閉じても大丈夫',
        body: '同じ端末で開き直すと、そのまま授業にもどれます。接続が切れたときも自動でつなぎ直します。',
      },
    ],
  },
  {
    id: 'answer',
    kicker: '理解度をえらぶ',
    title: 'ワンタップで「今の自分」を伝える',
    lead: '先生が問題を出すと、生徒の画面に3つの大きなボタンが出ます。えらんだ瞬間に、先生の画面のグラフが動きます。',
    blocks: [
      {
        kind: 'row',
        figures: [
          {
            shot: 'choose',
            caption: 'スマホ。押しやすい大きなボタン。',
            pins: [
              { key: 'ok', label: 'わかった！ 教えられる' },
              { key: 'unsure', label: 'だいたいOK 確認したい' },
              { key: 'help', label: '教えて いっしょに考えたい' },
            ],
          },
          {
            shot: 'choose-wide',
            caption: 'パソコンやChromebookでは、3つが横に並びます。',
          },
        ],
      },
      {
        kind: 'figure',
        figure: {
          shot: 'answering',
          caption: '先生の画面。回答が届くたびに、人数と割合がその場で増えていきます。',
          pins: [
            { key: 'title', label: 'いまの問題' },
            { key: 'stats', label: '回答済みの人数と内訳' },
            { key: 'match', label: 'そろったら「マッチング開始！」' },
          ],
        },
      },
      {
        kind: 'tip',
        tone: 'note',
        title: 'えらび直しもできます',
        body: 'マッチングまでは、生徒は何度でもえらび直せます。まだ選んでいない人も先生の画面でわかります。',
      },
    ],
  },
  {
    id: 'teach',
    kicker: '教え合い',
    title: 'グループができたら、教え合い',
    lead: '「わかった」生徒が「教えて」の生徒に教えるペア、確かめ合うグループ、先生と一緒に考える全体グループが自動でできます。グループには色と文字の目印がつきます。',
    blocks: [
      {
        kind: 'figure',
        figure: {
          shot: 'class',
          caption:
            '授業中の先生の画面（32人・16グループ）。どのグループが終わったか、だれが呼んでいるかがひと目でわかります。',
          pins: [
            { key: 'bar', label: '教え合い完了のグループ数と、もう一回チェックの進み' },
            { key: 'called', label: '先生をよんでいるグループ（オレンジの枠）' },
            { key: 'next', label: '呼ばれた順の「つぎはここ」' },
            { key: 'squad', label: 'おたすけ隊のようす（待機・おたすけ中・さがし中）' },
            { key: 'timer', label: '教え合いタイマー' },
          ],
        },
      },
      {
        kind: 'row',
        figures: [
          {
            shot: 'partner',
            caption: '相手さがし。目印を全画面に出して、教室で相手を見つけます。',
          },
          {
            shot: 'match',
            caption: 'グループの画面。役割、相手の名前、残り時間。',
            pins: [
              { key: 'timer', label: '教え合いの残り時間' },
              { key: 'chat', label: 'グループチャット' },
            ],
          },
          {
            shot: 'chat',
            caption: 'チャット。定型文ボタンで、すぐに話し始められます。',
            pins: [{ key: 'composer', label: '自由に書いて送れる' }],
          },
        ],
      },
      {
        kind: 'figure',
        figure: {
          shot: 'monitor',
          caption:
            '先生はどのグループのチャットも開けます。先生として書き込んだり、不適切な投稿を削除したりできます。',
          pins: [{ key: 'compose', label: '先生としてメッセージを送る' }],
        },
      },
      {
        kind: 'row',
        figures: [
          {
            shot: 'checking',
            caption: '「教え合い完了！」は全員で。押した人は、相手を待つあいだ取り消せます。',
            pins: [{ key: 'undo', label: 'まだ途中なら取り消せる' }],
          },
          {
            shot: 'card-half',
            caption: '先生の画面では「1/2」のように進み具合が出ます。全員そろうと完了に。',
          },
        ],
      },
    ],
  },
  {
    id: 'help',
    kicker: '困ったときは',
    title: '先生をよぶ・おたすけ隊',
    lead: 'つまずいたグループには2つの助けがあります。先生を呼ぶ「先生をよぶ」と、先に終わったクラスメイトが助けに行く「おたすけ隊」です。',
    blocks: [
      {
        kind: 'row',
        figures: [
          {
            shot: 'calls',
            caption:
              '呼び出しは、呼ばれた順に並びます。おたすけ隊が来ているグループには、青いしるしがつきます。',
            pins: [
              { key: 'toggle', label: '先生をよぶ のオン・オフ（授業中も切り替え可）' },
              { key: 'done', label: '対応したら押す' },
            ],
          },
          {
            shot: 'match-wide',
            caption: '生徒の画面（パソコン）。どちらのボタンもワンタップ。',
            pins: [
              { key: 'call', label: '先生をよぶ' },
              { key: 'peer', label: 'おたすけ隊をよぶ' },
            ],
          },
        ],
      },
      {
        kind: 'steps',
        items: [
          {
            title: '終わった生徒が「おたすけ隊」になる',
            body: 'グループの教え合いが完了すると、「おたすけ隊になる？」と表示されます。なると待機に入ります。',
          },
          {
            title: '考え中のグループが「おたすけ隊をよぶ」',
            body: '待機中の1人に、15秒の声かけが届きます。断られたり返事がなかったりすると、次の人に回ります。',
          },
          {
            title: '「行く！」で、そのグループへ',
            body: '助けに行ったグループのチャットに書き込めます。メッセージには「おたすけ」のしるしがつきます。',
          },
          {
            title: '「おたすけ完了」で待機にもどる',
            body: 'グループが終わるか、「ありがとう」で終わると待機にもどり、次の声かけを待ちます。',
          },
        ],
      },
      {
        kind: 'row',
        figures: [
          {
            shot: 'invite',
            caption: '教え合いが終わると、おたすけ隊にさそわれます。',
            pins: [{ key: 'invite', label: 'おたすけ隊になる' }],
          },
          {
            shot: 'offer',
            caption: '声かけ。グループの目印と残り時間が出ます。',
            pins: [
              { key: 'go', label: '行く！' },
              { key: 'later', label: '今はむり（次の人に回る）' },
            ],
          },
          {
            shot: 'visit',
            caption: 'おたすけ中。相手のグループとチャットで話せます。',
            pins: [{ key: 'finish', label: 'おたすけ完了' }],
          },
        ],
      },
      {
        kind: 'figure',
        figure: {
          shot: 'peer-wide',
          caption: '助けてもらう側の画面。だれが来てくれるかが出て、チャットで一緒に考えられます。',
          pins: [
            { key: 'coming', label: '「◯◯さんが来てくれるよ！」' },
            { key: 'badge', label: 'おたすけ隊のメッセージのしるし' },
          ],
        },
      },
      {
        kind: 'figure',
        figure: {
          shot: 'squad-details',
          caption:
            '先生の画面の「おたすけ隊」を開くと、だれがどのグループを助けているか、だれが待機中かがわかります。',
        },
      },
      {
        kind: 'tip',
        tone: 'note',
        title: '助けに行っても、元のグループのまま',
        body: '助けに行った生徒は、元のグループのメンバーのままです。先生の画面のグループも、人数も変わりません。1つのグループに行けるのは1人までです。',
      },
    ],
  },
  {
    id: 'wrap',
    kicker: 'ふりかえり',
    title: 'もう一回チェックと、授業のまとめ',
    lead: '教え合いのあとに理解度をもう一度聞いて、次の問題へ。授業を終えると、今日のまとめが自動でできあがります。',
    blocks: [
      {
        kind: 'row',
        figures: [
          {
            shot: 'recheck',
            caption: 'もう一回チェック。教え合いのあと、どうなった？',
          },
          {
            shot: 'ended',
            caption: '生徒の最後の画面。おたすけした回数もお祝いします。',
            pins: [{ key: 'helped', label: 'おたすけした回数' }],
          },
        ],
      },
      {
        kind: 'figure',
        figure: {
          shot: 'summary',
          caption: '今日の授業のまとめ。問題ごとの理解度と、教え合いの結果が並びます。',
          pins: [
            { key: 'kpi', label: '参加人数・問題数・「わかった」率' },
            { key: 'csv', label: 'CSVでダウンロード（Excel・スプレッドシート）' },
            { key: 'print', label: '印刷・PDFで保存' },
          ],
        },
      },
      {
        kind: 'figure',
        figure: {
          shot: 'summary-names',
          caption:
            '生徒ごとの回答。プロジェクターに映しても大丈夫なように、名前は最初は隠れています。印刷とCSVにはいつも名前が入ります。',
          pins: [{ key: 'toggle', label: '名前を表示 / 隠す' }],
        },
      },
    ],
  },
  {
    id: 'demo',
    kicker: 'デモモード',
    title: '架空の生徒30人と、1人で体験',
    lead: 'トップの「デモで試してみる」を押すと、架空の生徒30人が自動で参加・回答・教え合い・おたすけ隊をします。研修や校内での紹介にどうぞ。',
    blocks: [
      {
        kind: 'figure',
        figure: {
          shot: 'demo',
          caption:
            'デモ中の先生の画面。生徒たちは問題に合った会話をし、ときどき先生をよんだり、おたすけ隊をよんだりします。',
          pins: [{ key: 'pill', label: 'デモのしるし（ここからデモを終了）' }],
        },
      },
      {
        kind: 'tip',
        tone: 'tip',
        title: '自分のスマホで生徒役も',
        body: 'デモ中にスマホでQRコードを読み取ると、自分も生徒として参加できます。架空の生徒と話したり、おたすけ隊として助けに行ったりもできます。',
      },
    ],
  },
  {
    id: 'tips',
    kicker: '教室で使うコツ',
    title: '安心して使うために',
    lead: 'プロジェクターでの見せ方、端末とネットワーク、データの扱いについてまとめました。',
    blocks: [
      {
        kind: 'cards',
        items: [
          {
            glyph: 'eye',
            title: 'プロジェクターでは名前を隠す',
            body: '先生の画面の目のボタンで、生徒の名前をぼかして映せます。まとめの名前は最初から隠れています。',
          },
          {
            glyph: 'phoneQr',
            title: 'QRは全画面で',
            body: '「QRコード表示」→「全画面で表示」で、教室の後ろからでも読み取りやすくなります。',
          },
          {
            glyph: 'lock',
            title: 'そろったら締め切る',
            body: '「入室を締め切る」で、知らない人が入れなくなります。参加済みの生徒はつなぎ直せます。',
          },
          {
            glyph: 'compass',
            title: 'ネットワーク',
            body: '通信は HTTPS と WebSocket（wss://）です。学校のネットワークでこの2つが使えるようにしてください。',
          },
          {
            glyph: 'notebook',
            title: '記録を残すなら',
            body: '記録は授業が終わると消えます。残したいときは、まとめの画面から CSV か印刷・PDF で保存してください。',
          },
          {
            glyph: 'hourglass',
            title: 'メンテナンス枠',
            body: '更新は原則として毎週土曜 22:00–24:00 JST（軽微な更新は 23:00–24:00）に行います。',
          },
        ],
      },
      {
        kind: 'tip',
        tone: 'note',
        title: 'データと追跡について',
        body: 'アカウント・データベース・広告・外部のアクセス解析・追跡用のCookieは使いません。ブラウザに残るのは、表示の設定と、授業にもどるための情報だけです。',
      },
    ],
  },
  {
    id: 'faq',
    kicker: 'よくある質問',
    title: 'Q&A',
    blocks: [
      {
        kind: 'faq',
        items: [
          {
            q: 'アカウントは必要ですか？',
            a: 'アカウント登録やログインは不要です。トップページから部屋を作るだけで使えます。',
          },
          {
            q: '何人まで参加できますか？',
            a: `1つの部屋に${MAX_PARTICIPANTS}人までです。満員のときは、生徒の画面にその旨が表示されます。`,
          },
          {
            q: '生徒の名前や回答は残りますか？',
            a: 'サーバーのメモリにだけ置かれ、部屋を閉じるか12時間操作がないと自動で消えます。サーバーの再起動でも消えます。',
          },
          {
            q: '授業の途中で設定を変えられますか？',
            a: 'チャット・タイマー・もう一回チェック・先生をよぶ・おたすけ隊・グループの人数は、授業中もいつでも切り替えられます。',
          },
          {
            q: '英語でも使えますか？',
            a: '画面右上の言語の切り替えで、日本語と英語を端末ごとに選べます。先生と生徒で別の言語でも使えます。',
          },
        ],
      },
    ],
  },
];

const guideCopyJa = {
  documentTitle: 'TeachLoop 使い方ガイド',
  brandSuffix: '使い方ガイド',
  eyebrow: '先生・学校向けビジュアルガイド',
  title: { top: 'ワンタップの「わかった」から、', bottom: 'クラスの教え合いへ。' },
  lead: '準備から教え合い、おたすけ隊、授業のまとめまで。実際の画面で、TeachLoop の使い方をひと通りご紹介します。',
  pdf: 'PDFをダウンロード',
  pdfShort: 'PDF',
  pdfHint: 'A4・印刷用',
  toc: '目次',
  tocAria: 'ガイドの目次',
  chapterNo: (n: number) => `${n}章`,
  shotsNote: '画面は日本語表示・ライトテーマのものです。',
  figureNo: (n: number) => `図${n}`,
  pinsAria: (n: number) => `図中の番号${n}か所の説明`,
  expandFigure: (n: number) => `図${n}を拡大して見る`,
  /** The full-screen figure viewer (screenshots and diagrams, both guides). */
  viewer: {
    hint: 'ピンチ・ダブルタップで拡大',
    zoomIn: '拡大',
    zoomOut: '縮小',
    fit: '全体を表示',
    paneAria: '拡大表示。ドラッグで移動、＋と−で拡大・縮小、0で全体を表示',
  },
  tipLabel: { tip: 'ヒント', note: 'ポイント' },
  backToTop: 'ページの先頭へ',
  /** Header pill to the developer & architecture guide. */
  forDevelopers: '開発者向け',
  footer: 'TeachLoop 使い方ガイド',
  printCover: '先生・学校向け 使い方ガイド',
  printToc: 'このガイドの内容',
  chapters: chaptersJa,
};

export type GuideCopy = typeof guideCopyJa;

export const guideCopy = localized({ ja: guideCopyJa, en: guideCopyEn });
