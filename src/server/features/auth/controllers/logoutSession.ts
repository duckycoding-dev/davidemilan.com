import { sha256Hex } from '@/server/utils/crypto';
import type { DeleteSession } from '../repositories/deleteSession';

export interface LogoutSessionDeps {
  deleteSession: DeleteSession;
}

export type LogoutSession = (rawSessionToken: string | undefined) => Promise<void>;

export function createLogoutSession(deps: LogoutSessionDeps): LogoutSession {
  return async function logoutSession(rawSessionToken) {
    if (!rawSessionToken) {
      return;
    }
    const sessionId = await sha256Hex(rawSessionToken);
    await deps.deleteSession(sessionId);
  };
}
