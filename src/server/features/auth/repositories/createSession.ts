import type { DatabaseClient } from '@/server/libs/database/client';
import { sessions } from '@/server/libs/database/schema';
import type { SessionRecord } from '../types/auth';

export type CreateSession = (record: SessionRecord) => Promise<void>;

export function createCreateSession(db: DatabaseClient): CreateSession {
  return async function createSession(record) {
    await db.insert(sessions).values({
      id: record.id,
      githubLogin: record.githubLogin,
      githubId: record.githubId,
      expiresAt: record.expiresAt,
      createdAt: record.createdAt,
    });
  };
}
