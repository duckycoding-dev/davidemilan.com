import { describe, expect, it, vi } from 'vitest';

import { AuthenticationError, ForbiddenError } from '@/server/libs/errors/domain-errors';
import { sha256Hex } from '@/server/utils/crypto';
import { createCompleteGitHubLogin } from './completeGitHubLogin';

describe('completeGitHubLogin', () => {
  it('rejects mismatched OAuth state before calling GitHub', async () => {
    const exchangeGitHubCode = vi.fn();
    const fetchGitHubUser = vi.fn();
    const createSession = vi.fn();

    const completeLogin = createCompleteGitHubLogin({
      exchangeGitHubCode,
      fetchGitHubUser,
      createSession,
    });

    await expect(
      completeLogin({
        code: 'code-123',
        state: 'wrong-state',
        expectedState: 'expected-state',
        clientId: 'cid',
        clientSecret: 'csecret',
        redirectUri: 'https://davidemilan.com/api/auth/github/callback',
        allowedGitHubLogin: 'duckycoding-dev',
      }),
    ).rejects.toThrow(AuthenticationError);

    expect(exchangeGitHubCode).not.toHaveBeenCalled();
    expect(createSession).not.toHaveBeenCalled();
  });

  it('rejects GitHub accounts not matching the allowlist', async () => {
    const createSession = vi.fn();
    const completeLogin = createCompleteGitHubLogin({
      exchangeGitHubCode: vi.fn().mockResolvedValue('gh-token'),
      fetchGitHubUser: vi.fn().mockResolvedValue({ id: 99, login: 'intruder' }),
      createSession,
    });

    await expect(
      completeLogin({
        code: 'code-123',
        state: 'valid-state',
        expectedState: 'valid-state',
        clientId: 'cid',
        clientSecret: 'csecret',
        redirectUri: 'https://davidemilan.com/api/auth/github/callback',
        allowedGitHubLogin: 'duckycoding-dev',
      }),
    ).rejects.toThrow(ForbiddenError);

    expect(createSession).not.toHaveBeenCalled();
  });

  it('stores only the SHA-256 hash of the session token and returns the raw token for the cookie', async () => {
    const createdRecords: Array<{ id: string; githubLogin: string; githubId: number }> = [];
    const fixedNow = new Date('2026-12-18T00:00:00.000Z');

    const completeLogin = createCompleteGitHubLogin({
      exchangeGitHubCode: vi.fn().mockResolvedValue('gh-token'),
      fetchGitHubUser: vi.fn().mockResolvedValue({ id: 7, login: 'duckycoding-dev' }),
      createSession: async (record) => {
        createdRecords.push(record);
      },
      now: () => fixedNow,
    });

    const result = await completeLogin({
      code: 'code-123',
      state: 'valid-state',
      expectedState: 'valid-state',
      clientId: 'cid',
      clientSecret: 'csecret',
      redirectUri: 'https://davidemilan.com/api/auth/github/callback',
      allowedGitHubLogin: 'DuckyCoding-Dev',
    });

    expect(result.githubLogin).toBe('duckycoding-dev');
    expect(result.githubId).toBe(7);
    expect(createdRecords).toHaveLength(1);
    expect(createdRecords[0]?.id).toBe(await sha256Hex(result.rawSessionToken));
    expect(createdRecords[0]?.id).not.toBe(result.rawSessionToken);
  });
});
