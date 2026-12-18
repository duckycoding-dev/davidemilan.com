import { describe, expect, it, vi } from 'vitest';

import { sha256Hex } from '@/server/utils/crypto';
import { createVerifySession } from './verifySession';

describe('verifySession', () => {
  it('returns undefined when no token is provided', async () => {
    const findSessionById = vi.fn();
    const verify = createVerifySession({
      findSessionById,
      deleteSession: vi.fn(),
    });

    expect(await verify(undefined)).toBeUndefined();
    expect(findSessionById).not.toHaveBeenCalled();
  });

  it('deletes and rejects expired sessions', async () => {
    const token = 'expired-token';
    const hashed = await sha256Hex(token);
    const deleteSession = vi.fn().mockResolvedValue(undefined);

    const verify = createVerifySession({
      findSessionById: vi.fn().mockResolvedValue({
        id: hashed,
        githubLogin: 'duckycoding-dev',
        githubId: 7,
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
        expiresAt: new Date('2026-01-31T00:00:00.000Z'),
      }),
      deleteSession,
      now: () => new Date('2026-02-01T00:00:00.000Z'),
    });

    expect(await verify(token)).toBeUndefined();
    expect(deleteSession).toHaveBeenCalledWith(hashed);
  });

  it('returns active session when valid', async () => {
    const token = 'valid-token';
    const hashed = await sha256Hex(token);
    const expiresAt = new Date('2027-01-01T00:00:00.000Z');

    const verify = createVerifySession({
      findSessionById: vi.fn().mockResolvedValue({
        id: hashed,
        githubLogin: 'duckycoding-dev',
        githubId: 7,
        createdAt: new Date('2026-12-01T00:00:00.000Z'),
        expiresAt,
      }),
      deleteSession: vi.fn(),
      now: () => new Date('2026-12-18T00:00:00.000Z'),
    });

    expect(await verify(token)).toEqual({
      sessionId: hashed,
      githubLogin: 'duckycoding-dev',
      githubId: 7,
      expiresAt,
    });
  });
});
