import { localized } from '@/lib/i18n';
import { MAX_PARTICIPANTS } from '@/types/protocol';
import { devGuideCopyEn } from './copy.en';

/**
 * The developer & architecture guide (`/guide/dev` + A4 PDF). Japanese is the source;
 * `copy.en.ts` mirrors it block by block (checked by `DevGuidePage.test.tsx`). Public-safe
 * architecture only: no secrets, no exact abuse thresholds, no exploit detail.
 */

export type DevIcon =
  | 'browser'
  | 'server'
  | 'memory'
  | 'deploy'
  | 'pure'
  | 'sync'
  | 'slices'
  | 'privacy'
  | 'key'
  | 'roles'
  | 'limit'
  | 'input'
  | 'output'
  | 'coalesce'
  | 'bundle'
  | 'shift'
  | 'a11y';

export type DiagramName = 'system' | 'modules' | 'lifecycle' | 'security';

export type DevBlock =
  | { kind: 'p'; text: string }
  | { kind: 'steps'; items: readonly { title: string; body: string }[] }
  | { kind: 'cards'; items: readonly { icon: DevIcon; title: string; body: string }[] }
  | { kind: 'tip'; tone: 'tip' | 'note'; title: string; body: string }
  | {
      kind: 'diagram';
      diagram: DiagramName;
      caption: string;
      /** When the caption points left/right: the phone layout stacks top to bottom. */
      portraitCaption?: string;
    }
  | {
      kind: 'code';
      groups: readonly { title: string; lines: readonly { cmd: string; note: string }[] }[];
    };

export interface DevChapter {
  id: string;
  kicker: string;
  title: string;
  lead: string;
  blocks: readonly DevBlock[];
}

const chaptersJa: readonly DevChapter[] = [
  {
    id: 'overview',
    kicker: '全体像',
    title: 'シンプルさを設計の中心に',
    lead: 'TeachLoop の部屋は、授業1コマのあいだだけ生きています。アカウントもデータベースも持たず、1つのプロセスのメモリだけで、50人が同時に押してもすぐに反映される体験をつくっています。',
    blocks: [
      {
        kind: 'cards',
        items: [
          {
            icon: 'browser',
            title: 'フロントエンド',
            body: 'React 19・TypeScript（strict）・Vite。Tailwind CSS v4 のデザイントークンでライト／ダークを切り替え、文言は日本語と英語の2言語です。',
          },
          {
            icon: 'server',
            title: 'バックエンド',
            body: 'Python 3.13・Django 5.2・Django Channels 4 を Daphne（ASGI）で動かし、REST と WebSocket を1つのプロセスで受けます。',
          },
          {
            icon: 'memory',
            title: '状態はメモリだけ',
            body: '部屋はプロセスのメモリ上にだけ存在します。データベース・マイグレーション・外部キャッシュはありません。',
          },
          {
            icon: 'deploy',
            title: 'デプロイ',
            body: 'Render の静的サイト（フロント）と、常時起動の Web サービス1台（バックエンド）。部屋が消えないよう、デプロイは授業時間外に手動で行います。',
          },
        ],
      },
      {
        kind: 'tip',
        tone: 'note',
        title: 'なぜプロセスは1つなのか',
        body: '部屋の状態と接続のハブが同じメモリにあるので、部屋ごとのロック1つで整合性が保て、配信もメソッド呼び出しだけで済みます。そのかわり、ワーカーやインスタンスを増やしてはいけません。',
      },
    ],
  },
  {
    id: 'system',
    kicker: 'システム構成',
    title: 'リアルタイム通信のしくみ',
    lead: '部屋の作成と確認は HTTPS、授業中のやりとりはすべて WebSocket。どちらも同じ ASGI プロセスに届き、メモリ上の部屋ストアを読み書きします。',
    blocks: [
      {
        kind: 'diagram',
        diagram: 'system',
        caption:
          'ブラウザから、1つの ASGI プロセスの中の部屋ストアまで。実線は通信、矢印はデータの流れです。',
      },
      {
        kind: 'steps',
        items: [
          {
            title: '部屋をつくる・確かめる（HTTPS）',
            body: 'POST /api/rooms/ で部屋番号と先生用のトークンを発行。参加の前には GET /api/rooms/<code>/ で部屋があるかを確かめます。',
          },
          {
            title: 'WebSocket でつながる',
            body: '接続したら5秒以内に hello を送り、welcome と最初の state を受け取ります。先生か生徒かの役割は、このときに決まります。',
          },
          {
            title: '変更はロックの中で',
            body: '操作はすべて部屋ごとの asyncio.Lock の中で適用され、変化があれば部屋のリビジョンが進みます。',
          },
          {
            title: 'まとめて配信',
            body: '操作した本人にはすぐ、ほかの接続には 40ms ぶんをまとめた最新のスナップショットを送ります。前回と同じ内容なら送りません。',
          },
        ],
      },
      {
        kind: 'tip',
        tone: 'tip',
        title: 'チャネルレイヤーを使わない理由',
        body: 'Channels の InMemoryChannelLayer は、負荷が高いと配信の手間が接続数の2乗で増えました。プロセス内の Hub に置き換えて、p95 の遅延を 1.1 秒から 0.12 秒に縮めています。',
      },
    ],
  },
  {
    id: 'modules',
    kicker: 'モジュール構成',
    title: 'バックエンドとフロントエンドの対応',
    lead: 'Python 側は責務ごとに1ファイル。フロントエンドは機能ごとのスライスに分かれ、通信の型は両側で1対1に対応しています。',
    blocks: [
      {
        kind: 'diagram',
        diagram: 'modules',
        caption:
          '左が backend/classroom/、右が frontend/src/。中央の線は通信、いちばん下は型の1対1の対応です。',
        portraitCaption:
          '上が backend/classroom/、下が frontend/src/。間の矢印は通信、いちばん下は型の1対1の対応です。',
      },
      {
        kind: 'cards',
        items: [
          {
            icon: 'pure',
            title: '純粋関数で守るロジック',
            body: 'matching.py・snapshots.py・summary.py は副作用のない純粋関数。マッチングは固定データ（ゴールデンテスト）で、元のプロトタイプと同じ結果になることを確かめています。',
          },
          {
            icon: 'sync',
            title: 'プロトコルは同時に更新',
            body: 'protocol.py と types/protocol.ts は、いつも同じ変更の中で更新します。片側だけが新しい状態にはしません。',
          },
          {
            icon: 'slices',
            title: '機能ごとのスライス',
            body: 'features/ の下に landing・join・host・student・demo・guide。画面はルート単位で遅延読み込みされ、最初の読み込みを軽く保ちます。',
          },
        ],
      },
    ],
  },
  {
    id: 'lifecycle',
    kicker: '授業の流れと状態',
    title: '状態遷移と、競合しないおたすけ隊',
    lead: '部屋の状態は4つだけ。教え合いの最中（MATCHED）には、全員一致のチェックと、おたすけ隊のリレーが動きます。',
    blocks: [
      {
        kind: 'diagram',
        diagram: 'lifecycle',
        caption:
          '上が部屋の状態遷移、下が MATCHED の中で動くしくみ。おたすけ隊の処理はすべて部屋のロックの中で完結します。',
      },
      {
        kind: 'steps',
        items: [
          {
            title: '全員一致で完了',
            body: 'グループは、部屋にいるメンバー全員が「教え合い完了」を押したときにだけ完了になります。退室した人は数えません。',
          },
          {
            title: 'リクエストは古い順',
            body: 'おたすけ隊をよんだグループは、よんだ順に並びます。1グループに出せるオファーは1つ、1人の隊員が受けるオファーも1つだけです。',
          },
          {
            title: '15秒で次の隊員へ',
            body: '隊員は15秒以内に「行く」か「今はムリ」を選びます。断ったり時間切れになったりすると、まだ断っていない別の隊員に回ります。',
          },
          {
            title: 'ロックの中で await しない',
            body: 'おたすけ隊の処理は、部屋のロックの中で一度も await せずに走ります。2人が同じグループに向かうことは、構造的に起こりません。',
          },
        ],
      },
      {
        kind: 'tip',
        tone: 'note',
        title: 'オーバーレイモデル',
        body: '助けに行った隊員は、元のグループのメンバーのままです。訪問先のカードには「おたすけ中」を重ねて表示するだけなので、グループの構成も集計も崩れません。',
      },
    ],
  },
  {
    id: 'security',
    kicker: 'セキュリティとプライバシー',
    title: '守りを層に分ける',
    lead: '持たないデータは漏れません。そのうえで、届いたリクエストは何段もの確認を通り、生徒には自分に必要な分だけが返ります。',
    blocks: [
      {
        kind: 'diagram',
        diagram: 'security',
        caption:
          '上から、リクエストが通る確認の順番、データが消えるまでの流れ、速さと安定のための数字です。',
      },
      {
        kind: 'cards',
        items: [
          {
            icon: 'privacy',
            title: 'データを持たない',
            body: 'アカウント・メールアドレス・データベースはなし。記録はメモリだけで、部屋を閉じるか12時間操作がないと消え、再起動でも消えます。',
          },
          {
            icon: 'key',
            title: '先生用のトークン',
            body: '先生の権限は、部屋ごとに乱数で発行する256ビットのトークンだけ。比較は定数時間で行い、ログには残しません。',
          },
          {
            icon: 'roles',
            title: '役割ごとのビュー',
            body: '生徒に届くのは、自分の答え・全体の人数・自分のグループだけ。他の生徒の回答は送りません。',
          },
          {
            icon: 'limit',
            title: 'レート制限',
            body: `部屋の作成・確認・存在しない番号には IP ごとのトークンバケット、接続ごとにはメッセージとチャットの上限。1部屋は${MAX_PARTICIPANTS}人までです。`,
          },
          {
            icon: 'input',
            title: '入力の正規化',
            body: 'すべての入力をサーバーで検証します。名前やタイトルは NFKC、チャットは入力どおりの NFC で正規化し、制御文字・ゼロ幅文字・双方向制御文字を取り除いてから使います。',
          },
          {
            icon: 'output',
            title: '安全な出力',
            body: 'ユーザーの文字は React のテキストとしてだけ描画します。貼り付けた HTML は実行されない DOM でテキストにし、CSV は数式として動かないようにエスケープします。',
          },
        ],
      },
    ],
  },
  {
    id: 'performance',
    kicker: 'パフォーマンスとUI',
    title: '50人が同時に押しても、ぶれない画面',
    lead: '教室では、全員がほぼ同じ瞬間にボタンを押します。サーバーは配信をまとめ、画面は数字が増えてもレイアウトを動かしません。',
    blocks: [
      {
        kind: 'cards',
        items: [
          {
            icon: 'coalesce',
            title: 'まとめ送りと差分スキップ',
            body: '変更の通知は 40ms ぶんをまとめて1回に。直前に送ったビューと同じ内容なら、その接続には送りません。',
          },
          {
            icon: 'bundle',
            title: 'ルート単位の分割',
            body: '最初の JS は gzip で 150KB 以内。先生・生徒・参加・ガイドの画面と QR スキャナーは、必要になったときに読み込みます。',
          },
          {
            icon: 'shift',
            title: 'レイアウトシフトゼロ',
            body: '待機室の名前や集計、先生へのよび出しなど、増えていくリストは高さを固定して中でスクロール。数字は等幅にして、桁が変わっても揺れません。',
          },
          {
            icon: 'a11y',
            title: 'どの画面でも読める',
            body: 'スマホからプロジェクターまで。WCAG 2.2 AA のコントラスト、キーボード操作、動きを減らす設定、セーフエリアに対応しています。',
          },
        ],
      },
    ],
  },
  {
    id: 'quality',
    kicker: '品質とローカル開発',
    title: 'すべてのチェックを通してから',
    lead: '型・リント・フォーマット・テスト・ビルドを、バックエンドとフロントエンドの両方でそろえて確認します。警告もエラーと同じに扱います。',
    blocks: [
      {
        kind: 'code',
        groups: [
          {
            title: 'バックエンド（backend/）',
            lines: [
              { cmd: 'python manage.py runserver 8000', note: '開発サーバー（DB なし）' },
              { cmd: 'pytest', note: 'テスト' },
              { cmd: 'ruff check . && ruff format --check .', note: 'リントとフォーマット' },
              { cmd: 'mypy classroom', note: '型チェック（strict）' },
            ],
          },
          {
            title: 'フロントエンド（frontend/）',
            lines: [
              { cmd: 'npm run dev', note: 'http://localhost:5173' },
              { cmd: 'npm run typecheck && npm run lint', note: '型とリント' },
              { cmd: 'npm run test', note: 'Vitest + Testing Library' },
              { cmd: 'npm run format:check && npm run build', note: 'フォーマットとビルド' },
            ],
          },
        ],
      },
      {
        kind: 'tip',
        tone: 'tip',
        title: '日英はテストでそろえる',
        body: '画面の文言は copy.ts と copy.en.ts に分け、キーの対応と英語に日本語が混ざっていないことをテストで確かめています。このガイドの章や図の並びも同じです。',
      },
    ],
  },
];

/** Labels inside the SVG diagrams (file and function names stay as they are). */
const diagramsJa = {
  system: {
    title: 'システムとリアルタイム通信の構成図',
    desc: 'ブラウザは HTTPS で views.py に、WebSocket で consumers.py につながる。どちらも1つの ASGI プロセス（Daphne と Django Channels）の中にあり、store.py のメモリ上の部屋を asyncio.Lock の中で変更する。変更は hub.py が 40ms ごとにまとめて各接続へ知らせ、snapshots.py が役割ごとのビューをつくる。データベースはない。',
    browser: 'ブラウザ',
    teacher: '先生の画面',
    students: `生徒のスマホ ×${MAX_PARTICIPANTS}`,
    others: '参加・デモ・ガイド',
    lazy: 'ルート単位の遅延読み込み',
    httpsSub: '作成・確認',
    process: '単一プロセス · ASGI サーバー',
    viewsSub: '部屋の作成・確認',
    consumersSub: ['hello → welcome + state', '役割：先生 / 生徒'],
    hubSub: '40ms でまとめて配信',
    store: 'インメモリの部屋ストア',
    storeLines: [
      '部屋ごとに asyncio.Lock',
      'DB なし・メモリだけ',
      '12時間操作なしで自動削除',
      `1部屋 ${MAX_PARTICIPANTS}人まで`,
    ],
    snapshotsSub: '役割ごとのビュー',
    mutate: ['ロック内', 'で変更'],
    notify: 'rev+1 → 通知',
    view: 'ビュー',
    footnote: 'データベースなし ・ チャネルレイヤーなし ・ プロセスは常に1つ',
  },
  modules: {
    title: 'バックエンドとフロントエンドのモジュール対応図',
    desc: 'backend/classroom/ の views.py・consumers.py・hub.py・store.py・matching.py・snapshots.py・validators.py・ratelimit.py と、frontend/src/ の lib/api.ts・useRoomSocket・features（host, student, join, demo, guide）・components。views.py と lib/api.ts は HTTPS、consumers.py と useRoomSocket は WebSocket でつながり、protocol.py と types/protocol.ts は1対1で同期している。',
    backendSub: 'Python 3.13 · mypy strict',
    frontendSub: 'React 19 · TypeScript strict',
    sub: {
      hub: '接続への配信',
      views: 'REST エンドポイント',
      store: '部屋・ルール・ロック',
      consumers: 'WebSocket・役割',
      matching: 'マッチング',
      snapshots: '役割ごとのビュー',
      validators: '検証・正規化',
      ratelimit: 'トークンバケット',
      api: 'REST クライアント',
      join: '参加の流れ',
      socket: '再接続つき WebSocket',
      host: '先生の画面',
      student: '生徒の画面',
      demo: '架空の生徒30人',
      guide: 'ガイド・PDF',
      components: 'UI・チャット・グループ',
      protocolPy: 'メッセージと型の定義',
      protocolTs: 'protocol.py の写し',
    },
    mirror: '1対1で同期',
    mirrorSub: '同じ変更で両方を更新',
    legendPure: '純粋関数（副作用なし）',
    legendContract: '通信の契約',
    legendLazy: '遅延読み込みのルート',
  },
  lifecycle: {
    title: '授業の状態遷移とおたすけ隊の流れ',
    desc: '部屋は WAITING（待機室）から、授業スタートで ANSWERING（回答中）、マッチングで MATCHED（教え合い中）になる。MATCHED からは組み直し、次の問題で ANSWERING、授業を終えると ENDED。授業の終了とリセットはどの状態からでもでき、リセットで WAITING に戻る。MATCHED の中では、メンバー全員がチェックしたグループが完了になり、おたすけ隊はよんだ順に待機中の隊員へ1件ずつオファーされ、15秒で次の隊員に回る。',
    status: {
      WAITING: '待機室',
      ANSWERING: '回答中',
      MATCHED: '教え合い中',
      ENDED: '授業終了',
    },
    start: '授業スタート',
    match: 'マッチング',
    end: '授業を終える',
    next: '次の問題',
    rematch: '組み直す',
    reset: 'リセット',
    anyState: '「授業を終える」「リセット」はどの状態からでもできます',
    inside: 'MATCHED の中で',
    unanimous: '全員一致の完了',
    unanimousLines: [
      '部屋にいる全員がチェックしたら',
      'グループの完了を確定',
      '退室した人は数えない',
    ],
    squad: 'おたすけ隊のリレー（room.lock の中）',
    queue: 'よんだグループ',
    queueSub: '古い順',
    offered: '15秒で返事',
    helping: '訪問中',
    standby: '待機中',
    accept: '行く',
    pick: 'ランダムに1人',
    decline: ['断る・時間切れ', '→ 次の隊員へ'],
    finish: 'おたすけ完了',
    guarantee: '1グループに1件 ・ 1人に1件 ・ ロック内で await しない',
  },
  security: {
    title: 'セキュリティ・プライバシー・パフォーマンスの設計図',
    desc: 'リクエストはオリジン確認、レート制限、検証と正規化、役割の確認、部屋のロック、役割ごとの安全な出力の順に通る。データは部屋をつくるとメモリにだけ置かれ、データベースには書かれず、部屋を閉じるか12時間操作がないと消え、再起動でもすべて消える。配信は40msでまとめ、p95遅延は0.12秒、最初のJSは150KB以内、レイアウトシフトはゼロ。',
    laneRequest: 'リクエストの守り',
    laneData: 'データの一生',
    laneSpeed: '速さと安定',
    stages: [
      { title: 'オリジン確認', lines: ['許可リストだけ'] },
      { title: 'レート制限', lines: ['IP・接続ごと'] },
      { title: '検証・正規化', lines: ['NFKC / NFC', '制御文字を除去'] },
      { title: '役割の確認', lines: ['先生のトークン', '定数時間で比較'] },
      { title: '部屋のロック', lines: ['asyncio.Lock'] },
      { title: '安全な出力', lines: ['役割ごとのビュー', 'テキストだけ描画'] },
    ],
    milestones: [
      { title: '部屋をつくる', sub: 'メモリの上だけ' },
      { title: '授業中', sub: 'DB に書かない' },
      { title: '閉じる・12時間', sub: '自動で削除' },
      { title: '再起動', sub: 'すべて消える' },
    ],
    metrics: [
      { value: '40 ms', label: 'まとめ送りの間隔' },
      { value: '0.12 s', label: 'p95 遅延（Hub 化後）' },
      { value: '≤ 150 KB', label: '最初の JS（gzip）' },
      { value: '0', label: 'レイアウトシフト' },
    ],
  },
};

const devGuideCopyJa = {
  documentTitle: 'TeachLoop 開発者ガイド',
  brandSuffix: '開発者ガイド',
  eyebrow: '開発者・技術担当の方へ',
  title: { top: 'ひとつのプロセスで、', bottom: 'クラス全員をリアルタイムに。' },
  lead: 'TeachLoop のしくみを、構成図でひと通り。通信と状態の流れ、モジュールの対応、おたすけ隊の競合しない設計、セキュリティとパフォーマンスの考え方を紹介します。',
  pdf: 'PDFをダウンロード',
  pdfShort: 'PDF',
  pdfHint: 'A4・印刷用・図はベクター',
  toc: '目次',
  tocAria: '開発者ガイドの目次',
  chapterNo: (n: number) => `${n}章`,
  figureNo: (n: number) => `図${n}`,
  tipLabel: { tip: 'ヒント', note: 'ポイント' },
  expandDiagram: '全体図を拡大',
  expandDiagramAria: (n: number) => `図${n}の全体図を拡大して見る`,
  copyCommand: (cmd: string) => `${cmd} をコピー`,
  copied: 'コピーしました',
  backToTop: 'ページの先頭へ',
  userGuide: '使い方ガイド',
  footer: 'TeachLoop 開発者ガイド',
  printToc: 'このガイドの内容',
  /** The hero's at-a-glance numbers. */
  facts: [
    { value: '1', label: 'プロセス' },
    { value: '0', label: 'データベース' },
    { value: `${MAX_PARTICIPANTS}`, label: '人／部屋' },
    { value: '12 h', label: '操作なしで消去' },
  ],
  diagrams: diagramsJa,
  chapters: chaptersJa,
};

export type DevGuideCopy = typeof devGuideCopyJa;

export const devGuideCopy = localized({ ja: devGuideCopyJa, en: devGuideCopyEn });
