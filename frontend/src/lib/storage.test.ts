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

  it('gives each demo room an unguessable, stable seed for its bots', () => {
    const a = storage.demoSeed('111111');
    expect(a).toMatch(/^[a-z0-9]{12}$/);
    expect(storage.demoSeed('111111')).toBe(a);
    expect(storage.demoSeed('222222')).not.toBe(a);
    expect(a).not.toContain('111111');
  });
});
