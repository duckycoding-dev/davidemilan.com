import { eq } from 'drizzle-orm';

import type { DatabaseClient } from '@/server/libs/database/client';
import { sessions } from '@/server/libs/database/schema';
import type { SessionRecord } from '../types/auth';

export type FindSessionById = (sessionId: string) => Promise<SessionRecord | undefined>;

export function createFindSessionById(db: DatabaseClient): FindSessionById {
  return async function findSessionById(sessionId) {
    const rows = await db.select().from(sessions).where(eq(sessions.id, sessionId)).limit(1);
    const row = rows[0];
    if (!row) {
      return undefined;
    }

    return {
      id: row.id,
      githubLogin: row.githubLogin,
      githubId: row.githubId,
      expiresAt: row.expiresAt,
      createdAt: row.createdAt,
    };
  };
}
