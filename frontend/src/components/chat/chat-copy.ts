/** Copy shared by the student chat and the teacher's chat monitor. */
export const chatCopy = {
  title: 'グループチャット',
  open: 'グループチャット',
  teacherName: '先生',
  deleted: '先生がこのメッセージを削除しました',
  empty: 'まだメッセージはありません。',
  emptyStudentHint: '下のボタンから話しかけてみよう！',
  notice: 'このチャットは先生も見ることができます。次の問題に進むと消えます。',
  placeholder: 'メッセージを入力',
  teacherPlaceholder: '先生としてメッセージを送る',
  send: '送信',
  newMessages: '新しいメッセージ',
  turnedOff: '先生がチャットをオフにしました。',
  quickPhrases: [
    { glyph: 'askBubble', text: 'どこがわからない？' },
    { glyph: 'thumbsUp', text: 'わかった！' },
    { glyph: 'replay', text: 'もう一回説明して' },
    { glyph: 'heart', text: 'ありがとう！' },
  ],
  unread: (n: number) => `未読 ${n}件`,
} as const;

export function formatChatTime(at: number): string {
  return new Date(at).toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' });
}
