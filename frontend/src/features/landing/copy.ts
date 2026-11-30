import { localized } from '@/lib/i18n';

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
  },
  notFound: {
    title: 'Page not found',
    body: 'Check that the URL is correct.',
    home: 'Back to home',
  },
};

export const landingCopy = localized({ ja: landingCopyJa, en: landingCopyEn });
