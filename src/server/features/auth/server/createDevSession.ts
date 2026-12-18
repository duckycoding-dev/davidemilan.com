import { createDatabaseClient } from '@/server/libs/database/client';
import { ForbiddenError } from '@/server/libs/errors/domain-errors';
import { generateRandomToken, sha256Hex } from '@/server/utils/crypto';
import { createCreateSession } from '../repositories/createSession';
import { SESSION_TTL_SECONDS } from '../types/auth';

export interface DevSessionResult {
  rawSessionToken: string;
  githubLogin: string;
  githubId: number;
  expiresAt: Date;
}

/**
 * Local development convenience login — hard-blocked unless APP_ENV === 'development'.
 */
export async function createDevSession(
  d1: D1Database,
  appEnv: 'development' | 'production',
  allowedGitHubLogin: string,
): Promise<DevSessionResult> {
  if (appEnv !== 'development') {
    throw new ForbiddenError('Development login is disabled in production');
  }

  const db = createDatabaseClient(d1);
  const persistSession = createCreateSession(db);
  const rawSessionToken = generateRandomToken(32);
  const sessionId = await sha256Hex(rawSessionToken);
  const createdAt = new Date();
  const expiresAt = new Date(createdAt.getTime() + SESSION_TTL_SECONDS * 1000);

  await persistSession({
    id: sessionId,
    githubLogin: allowedGitHubLogin,
    githubId: 0,
    createdAt,
    expiresAt,
  });

  return {
    rawSessionToken,
    githubLogin: allowedGitHubLogin,
    githubId: 0,
    expiresAt,
  };
}
