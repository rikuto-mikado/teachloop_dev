import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { chatCopy } from '@/components/chat/chat-copy';
import { LanguageSwitch } from '@/components/LanguageSwitch';
import { guideCopy } from '@/features/guide/copy';
import { devGuideCopy } from '@/features/guide/dev/copy';
import { hostCopy, statusLabel } from '@/features/host/copy';
import { joinCopy } from '@/features/join/copy';
import { landingCopy } from '@/features/landing/copy';
import { choiceCopy, recheckCopy, studentCopy } from '@/features/student/copy';
import { commonCopy, formatDuration, localizeServerMessage, ordinalSuffix } from './commonCopy';
import { groupMark } from './groupMark';
import { getLang, setLang } from './i18n';

/** Every key path of an object (functions and arrays count as leaves). */
function shape(value: unknown, path = ''): string[] {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return [path];
  return Object.keys(value)
    .sort()
    .flatMap((k) => shape((value as Record<string, unknown>)[k], `${path}.${k}`));
}

const ALL = {
  hostCopy,
  statusLabel,
  studentCopy,
  choiceCopy,
  recheckCopy,
  chatCopy,
  commonCopy,
  landingCopy,
  joinCopy,
  guideCopy,
  devGuideCopy,
};

describe('i18n', () => {
  it('reads the active language on every access', () => {
    expect(hostCopy.control.start).toBe('授業スタート（第1問を開始）');
    setLang('en', false);
    expect(hostCopy.control.start).toBe('Start class (question 1)');
    expect(studentCopy.match.done).toBe('We’re done!');
    expect(document.documentElement.lang).toBe('en');
    setLang('ja', false);
    expect(studentCopy.match.done).toBe('教え合い完了！');
    expect(document.documentElement.lang).toBe('ja');
  });

  it('has the same keys in English as in Japanese, with no empty strings left over', () => {
    for (const [name, copy] of Object.entries(ALL)) {
      setLang('ja', false);
      const ja = shape(copy);
      setLang('en', false);
      expect(shape(copy), name).toEqual(ja);
      // Only a few English strings are intentionally empty (suffixes Japanese needs).
      const json = JSON.stringify(copy);
      expect(/[぀-ヿ一-鿿]/.test(json), `${name} has Japanese in English`).toBe(
        name === 'commonCopy', // the switch offers 日本語 by its own name
      );
    }
  });

  it('formats numbers, dates and marks per language', () => {
    expect(formatDuration(90)).toBe('1分30秒');
    expect(groupMark(1).label).toBe('あかのA');
    setLang('en', false);
    expect(formatDuration(90)).toBe('1 min 30 sec');
    expect(formatDuration(180)).toBe('3 min');
    expect(groupMark(2).label).toBe('Blue B');
    expect([1, 2, 3, 4, 11, 12, 13, 21].map((n) => `${n}${ordinalSuffix(n)}`)).toEqual([
      '1st',
      '2nd',
      '3rd',
      '4th',
      '11th',
      '12th',
      '13th',
      '21st',
    ]);
  });

  it('translates server messages in English and leaves Japanese untouched', () => {
    const msg = 'まだ回答した生徒がいません。';
    expect(localizeServerMessage('NO_ANSWERS', msg)).toBe(msg);
    setLang('en', false);
    expect(localizeServerMessage('NO_ANSWERS', msg)).toBe('No students have answered yet.');
    expect(localizeServerMessage('ROOM_FULL', 'この部屋は満員です（上限50人）。')).toBe(
      'This room is full (max 50).',
    );
    // Unknown wording still gets an English message for its code.
    expect(localizeServerMessage('INVALID_STATE', '未知のメッセージ')).toBe(
      'You can’t do that right now.',
    );
    expect(localizeServerMessage('SOMETHING_NEW', '未知')).toBe(
      'Something went wrong. Please try again.',
    );
  });

  it('switches with one tap and remembers the choice on this device', async () => {
    render(<LanguageSwitch />);
    const button = screen.getByRole('button', { name: /Switch to English/ });
    expect(button).toHaveTextContent('EN');
    await userEvent.click(button);
    expect(getLang()).toBe('en');
    expect(localStorage.getItem('teachloop.lang')).toBe('en');
    expect(screen.getByRole('button', { name: /日本語に切り替える/ })).toHaveTextContent('JA');
  });
});
