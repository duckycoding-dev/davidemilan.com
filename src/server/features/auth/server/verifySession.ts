import { createDatabaseClient } from '@/server/libs/database/client';
import type { AdminSession } from '@/server/types/env';
import { createVerifySession } from '../controllers/verifySession';
import { createDeleteSession } from '../repositories/deleteSession';
import { createFindSessionById } from '../repositories/findSessionById';

export async function verifySession(
  d1: D1Database,
  rawSessionToken: string | undefined,
): Promise<AdminSession | undefined> {
  const db = createDatabaseClient(d1);
  const execute = createVerifySession({
    findSessionById: createFindSessionById(db),
    deleteSession: createDeleteSession(db),
  });

  return execute(rawSessionToken);
}
