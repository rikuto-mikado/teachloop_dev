import { localized } from '@/lib/i18n';
import { MAX_PARTICIPANTS } from '@/types/protocol';

const joinCopyJa = {
  notFound: '部屋が見つかりません。番号を確認してください。',
  locked: '現在この部屋は入室が締め切られています。',
  full: `この部屋は満員です（上限${MAX_PARTICIPANTS}人）。`,
  roomCode: '部屋番号',
  title: '部屋に参加する',
  sub: '先生から伝えられた6桁の部屋番号を入力してね',
  checking: '部屋を確認しています…',
  or: 'または',
  scan: 'QRコードを読み取る',
  typeCode: '番号を入力する',
};

const joinCopyEn: typeof joinCopyJa = {
  notFound: 'Room not found. Check the code.',
  locked: 'Entry to this room is closed right now.',
  full: `This room is full (max ${MAX_PARTICIPANTS}).`,
  roomCode: 'Room code',
  title: 'Join a room',
  sub: 'Enter the 6-digit room code from your teacher',
  checking: 'Checking the room…',
  or: 'or',
  scan: 'Scan QR code',
  typeCode: 'Enter the code',
};

export const joinCopy = localized({ ja: joinCopyJa, en: joinCopyEn });
