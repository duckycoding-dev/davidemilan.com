import { eq } from 'drizzle-orm';

import type { DatabaseClient } from '@/server/libs/database/client';
import { sessions } from '@/server/libs/database/schema';

export type DeleteSession = (sessionId: string) => Promise<void>;

export function createDeleteSession(db: DatabaseClient): DeleteSession {
  return async function deleteSession(sessionId) {
    await db.delete(sessions).where(eq(sessions.id, sessionId));
  };
}
