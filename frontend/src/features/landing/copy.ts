import { localized } from '@/lib/i18n';
import { MAX_PARTICIPANTS } from '@/types/protocol';

/** Landing, footer and not-found copy. */
const landingCopyJa = {
  tagAccent: 'ポチッと',
  tagMain: 'ミニ先生',
  noAccount: 'アカウント登録なし・すぐに使えます',
  headline: { top: '「わかった」も「教えて」も、', bottom: 'その場で見える。' },
  lead: '生徒はワンタップで理解度を送るだけ。先生の画面にクラスの様子が集まり、教え合いのペアを一瞬でつくれます。',
  create: {
    eyebrow: '先生・進行役の方',
    title: '部屋を作成する',
    body: '部屋番号とQRコードを発行します。',
    busy: '作成中',
  },
  join: {
    eyebrow: '生徒の方',
    title: '部屋に参加する',
    body: '部屋番号の入力か、QRコードの読み取りで参加します。',
  },
  createFailed: '部屋を作成できませんでした。もう一度お試しください。',
  howTo: '使い方',
  steps: {
    pick: {
      title: '理解度をえらぶ',
      shortTitle: 'えらぶ',
      body: '問題を解いたら、今の自分に近いものをタップ。',
    },
    pair: {
      title: 'ペアが自動で決まる',
      shortTitle: 'ペアが決まる',
      body: '「わかった」と「教えてほしい」を先生がワンボタンでマッチング。',
    },
    teach: {
      title: '教え合う',
      shortTitle: '教え合う',
      body: '終わったら完了ボタン。先生の画面にすぐ反映されます。',
    },
  },
  demo: 'デモで試してみる',
  demoSub: '架空の生徒30人が自動で動くので、1人で流れを体験できます',
  footer: {
    product: '授業中の「わかった」と「教えて」をつなぐ、理解度チェック＆教え合いアプリ。',
    privacy: '部屋は授業のあいだだけ使えます。記録は部屋を閉じるか、12時間たつと自動で消えます。',
    github: (user: string) => `制作者 ${user} の GitHub（新しいタブで開きます）`,
    /** Opens the privacy & usage dialog (for teachers and school IT reviewers). */
    guide: 'データと利用案内',
    /** The card that opens the visual user guide (`/guide`). */
    guideCard: {
      eyebrow: '画面付き・A4 PDF あり',
      title: '使い方ガイド',
    },
    version: (date: string) => `バージョン ${date}（この日に更新）`,
    maintenance: 'メンテナンス枠',
    maintenanceWhen: '毎週土曜 22:00–24:00 JST',
    maintenanceInfo: 'メンテナンスについて',
    maintenanceNote:
      'システムの更新は原則として毎週土曜 22:00–24:00（軽微な更新は 23:00–24:00）に必要に応じて行います。セキュリティ対応など緊急時は上記以外でも一時的にご利用いただけない場合があります。',
  },
  guide: {
    title: 'データと利用案内',
    lead: 'TeachLoop が扱うデータと、学校で使うときのご案内です。',
    /** The three guarantees, readable at a glance before the details. */
    chips: {
      account: 'アカウント不要',
      storage: 'DB保存なし・12時間で自動消去',
      tracking: '広告・追跡ゼロ',
    },
    sections: {
      data: {
        title: 'データはずっとは残りません',
        points: [
          'アカウント登録・ログイン・メールアドレスは不要です。',
          '名前・回答・チャット・授業のまとめは、サーバーのメモリの中にだけ置かれます（データベースには保存しません）。',
          '部屋を閉じるか、12時間操作がないと自動で消えます。サーバーの再起動でも消えます。',
        ],
      },
      device: {
        title: '端末に残るもの・追跡なし',
        points: [
          '広告・外部のアクセス解析・追跡用のCookieは使いません。',
          'ブラウザに保存するのは、表示の設定（テーマ・言語・音）と、うっかり再読み込みしたときに授業へ戻るための情報だけです。',
        ],
      },
      classroom: {
        title: '授業で使うには',
        points: [
          'アプリのインストールは不要です。スマホ・タブレット・Chromebook・パソコンの新しいブラウザで使えます。',
          '通信は暗号化されています（HTTPS と WebSocket の wss://）。学校のネットワークでこの2つが使えるようにしてください。',
          `1つの部屋に${MAX_PARTICIPANTS}人まで参加できます。プロジェクターに映すときは、生徒の名前を隠す表示に切り替えられます。`,
        ],
      },
      maintenance: {
        title: 'メンテナンスと記録の保存',
        points: [
          '更新は原則として毎週土曜 22:00–24:00 JST（軽微な更新は 23:00–24:00）に行います。セキュリティ対応など緊急時は、これ以外の時間にも一時的に使えないことがあります。',
          '記録を残したいときは、授業の終わりの画面から CSV を保存するか、印刷・PDF保存をしてください。',
        ],
      },
    },
  },
  notFound: {
    title: 'ページが見つかりません',
    body: 'URLが正しいか確認してください。',
    home: 'トップへもどる',
  },
};

const landingCopyEn: typeof landingCopyJa = {
  tagAccent: 'One tap, ',
  tagMain: 'a mini teacher',
  noAccount: 'No sign-up · ready in seconds',
  headline: { top: '“Got it” and “Help me,”', bottom: 'visible right away.' },
  lead: 'Students answer with one tap. You see the whole class and pair them up instantly.',
  create: {
    eyebrow: 'For teachers and hosts',
    title: 'Create a room',
    body: 'Get a room code and a QR code.',
    busy: 'Creating',
  },
  join: {
    eyebrow: 'For students',
    title: 'Join a room',
    body: 'Enter the room code or scan the QR code.',
  },
  createFailed: 'Couldn’t create a room. Please try again.',
  howTo: 'How it works',
  steps: {
    pick: {
      title: 'Pick how you feel',
      shortTitle: 'Pick',
      body: 'After solving, tap the face that fits you best.',
    },
    pair: {
      title: 'Pairs form automatically',
      shortTitle: 'Get paired',
      body: 'One button matches “Got it” students with “Help me” students.',
    },
    teach: {
      title: 'Teach each other',
      shortTitle: 'Teach',
      body: 'Press Done when finished — it shows on the teacher’s screen right away.',
    },
  },
  demo: 'Try the demo',
  demoSub: '30 simulated students play along, so you can try the whole flow alone',
  footer: {
    product:
      'An understanding check & peer-teaching app that connects “Got it” and “Help me” in class.',
    privacy:
      'Rooms last for one class. Records are deleted when the room closes or automatically after 12 hours.',
    github: (user: string) => `GitHub of the author, ${user} (opens in a new tab)`,
    guide: 'Privacy & usage',
    guideCard: {
      eyebrow: 'Visual guide · A4 PDF',
      title: 'User Guide',
    },
    version: (date: string) => `Version ${date} (updated that day)`,
    maintenance: 'Maintenance',
    maintenanceWhen: 'Sat 22:00–24:00 JST',
    maintenanceInfo: 'About maintenance',
    maintenanceNote:
      'Planned updates run as needed on Saturdays 22:00–24:00 JST (minor updates 23:00–24:00). Urgent security fixes may cause brief downtime outside this window.',
  },
  guide: {
    title: 'Privacy & usage',
    lead: 'What TeachLoop does with data, and what to know before using it at school.',
    chips: {
      account: 'No account needed',
      storage: 'No database · erased in 12 h',
      tracking: 'Zero ads & tracking',
    },
    sections: {
      data: {
        title: 'Nothing is kept for good',
        points: [
          'No account, login or email address is needed.',
          'Names, answers, chats and class summaries live only in the server’s memory — never in a database.',
          'They are deleted automatically when the room closes or after 12 hours without activity, and whenever the server restarts.',
        ],
      },
      device: {
        title: 'On your device · no tracking',
        points: [
          'No ads, no third-party analytics, no tracking cookies.',
          'Your browser keeps only display settings (theme, language, sound) and what it needs to bring you back to a class after an accidental reload.',
        ],
      },
      classroom: {
        title: 'Using it in class',
        points: [
          'Nothing to install: it runs in current browsers on phones, tablets, Chromebooks and PCs.',
          'Connections are encrypted (HTTPS and WebSocket wss://); your school network needs to allow both.',
          `Up to ${MAX_PARTICIPANTS} people per room. When projecting, you can switch to hiding student names.`,
        ],
      },
      maintenance: {
        title: 'Maintenance & keeping records',
        points: [
          'Updates run as needed on Saturdays 22:00–24:00 JST (minor ones 23:00–24:00). Urgent security fixes may cause brief downtime outside this window.',
          'To keep a record, save the CSV or print / save as PDF from the end-of-class screen.',
        ],
      },
    },
  },
  notFound: {
    title: 'Page not found',
    body: 'Check that the URL is correct.',
    home: 'Back to home',
  },
};

export const landingCopy = localized({ ja: landingCopyJa, en: landingCopyEn });
