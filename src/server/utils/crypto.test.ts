import { describe, expect, it } from 'vitest';

import { generateRandomToken, sha256Hex, timingSafeEqualStrings } from './crypto';

describe('crypto utils', () => {
  it('generates URL-safe random tokens of expected entropy', () => {
    const first = generateRandomToken(32);
    const second = generateRandomToken(32);

    expect(first).not.toBe(second);
    expect(first).toMatch(/^[A-Za-z0-9_-]{43}$/);
  });

  it('computes deterministic lowercase SHA-256 hex digests', async () => {
    const hash = await sha256Hex('hello');
    expect(hash).toBe('2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824');
  });

  it('compares strings in constant time', () => {
    expect(timingSafeEqualStrings('abc123', 'abc123')).toBe(true);
    expect(timingSafeEqualStrings('abc123', 'abc124')).toBe(false);
    expect(timingSafeEqualStrings('abc', 'abcd')).toBe(false);
  });
});
