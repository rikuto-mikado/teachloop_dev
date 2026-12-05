import type { GlyphName } from '@/components/icons/glyphs';
import { byLang, localized } from '@/lib/i18n';

/** Copy shared by the student chat and the teacher's chat monitor. */
const chatCopyJa = {
  title: 'グループチャット',
  open: 'グループチャット',
  teacherName: '先生',
  helperTag: 'おたすけ',
  helperAria: 'おたすけ隊',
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
  ] as readonly { glyph: GlyphName; text: string }[],
  unread: (n: number) => `未読 ${n}件`,
  you: 'あなた',
  deleteAria: (text: string) => `「${text}」を削除`,
};

const chatCopyEn: typeof chatCopyJa = {
  title: 'Group chat',
  open: 'Group chat',
  teacherName: 'Teacher',
  helperTag: 'Helper',
  helperAria: 'Helper Squad',
  deleted: 'The teacher deleted this message',
  empty: 'No messages yet.',
  emptyStudentHint: 'Say hi with the buttons below!',
  notice: 'Your teacher can see this chat. It disappears when the next question starts.',
  placeholder: 'Type a message',
  teacherPlaceholder: 'Send a message as the teacher',
  send: 'Send',
  newMessages: 'New messages',
  turnedOff: 'Your teacher turned chat off.',
  quickPhrases: [
    { glyph: 'askBubble', text: 'Which part is hard?' },
    { glyph: 'thumbsUp', text: 'Got it!' },
    { glyph: 'replay', text: 'Can you explain again?' },
    { glyph: 'heart', text: 'Thank you!' },
  ],
  unread: (n: number) => `${n} unread`,
  you: 'You',
  deleteAria: (text: string) => `Delete “${text}”`,
};

export const chatCopy = localized({ ja: chatCopyJa, en: chatCopyEn });

export function formatChatTime(at: number): string {
  return new Date(at).toLocaleTimeString(byLang({ ja: 'ja-JP', en: 'en-US' }), {
    hour: '2-digit',
    minute: '2-digit',
  });
}
