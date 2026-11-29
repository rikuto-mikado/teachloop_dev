import { describe, expect, it } from 'vitest';
import { extractRoomCode, isRoomCode } from './roomCode';

describe('extractRoomCode', () => {
  it('reads invite URLs and bare codes', () => {
    expect(extractRoomCode('https://teachloop.example/join?room=048213')).toBe('048213');
    expect(extractRoomCode(' 482910 ')).toBe('482910');
  });

  it('rejects anything that is not exactly 6 digits', () => {
    expect(extractRoomCode('https://teachloop.example/join?room=12345')).toBeNull();
    expect(extractRoomCode('https://evil.example/?room=12345a')).toBeNull();
    expect(extractRoomCode('hello')).toBeNull();
    expect(isRoomCode('1234567')).toBe(false);
  });
});
