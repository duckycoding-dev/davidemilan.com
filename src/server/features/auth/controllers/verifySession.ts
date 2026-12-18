import type { AdminSession } from '@/server/types/env';
import { sha256Hex } from '@/server/utils/crypto';
import type { DeleteSession } from '../repositories/deleteSession';
import type { FindSessionById } from '../repositories/findSessionById';

export interface VerifySessionDeps {
  findSessionById: FindSessionById;
  deleteSession: DeleteSession;
  now?: () => Date;
}

export type VerifySession = (
  rawSessionToken: string | undefined,
) => Promise<AdminSession | undefined>;

export function createVerifySession(deps: VerifySessionDeps): VerifySession {
  const getNow = deps.now ?? (() => new Date());

  return async function verifySession(rawSessionToken) {
    if (!rawSessionToken) {
      return undefined;
    }

    const sessionId = await sha256Hex(rawSessionToken);
    const record = await deps.findSessionById(sessionId);
    if (!record) {
      return undefined;
    }

    if (record.expiresAt.getTime() <= getNow().getTime()) {
      await deps.deleteSession(record.id);
      return undefined;
    }

    return {
      sessionId: record.id,
      githubLogin: record.githubLogin,
      githubId: record.githubId,
      expiresAt: record.expiresAt,
    };
  };
}
