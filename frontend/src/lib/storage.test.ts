import { describe, expect, it, vi } from 'vitest';
import { storage } from './storage';

describe('storage', () => {
  it('creates one stable, protocol-valid student id', () => {
    const id = storage.studentId();
    expect(id).toMatch(/^[A-Za-z0-9_-]{4,64}$/);
    expect(storage.studentId()).toBe(id);
  });

  it('keeps host tokens per room and forgets them', () => {
    storage.setHostToken('123456', 'tok');
    expect(storage.hostToken('123456')).toBe('tok');
    storage.forgetHostToken('123456');
    expect(storage.hostToken('123456')).toBeNull();
  });

  it('never throws when storage is unavailable', () => {
    const spy = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    expect(storage.joinedName('123456')).toBeNull();
    expect(storage.privacy()).toBe(false);
    spy.mockRestore();
  });
});
