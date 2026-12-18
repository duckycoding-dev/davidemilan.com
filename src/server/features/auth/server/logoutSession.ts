import { createDatabaseClient } from '@/server/libs/database/client';
import { createLogoutSession } from '../controllers/logoutSession';
import { createDeleteSession } from '../repositories/deleteSession';

export async function logoutSession(
  d1: D1Database,
  rawSessionToken: string | undefined,
): Promise<void> {
  const db = createDatabaseClient(d1);
  const execute = createLogoutSession({
    deleteSession: createDeleteSession(db),
  });

  await execute(rawSessionToken);
}
