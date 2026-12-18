import { createDatabaseClient } from '@/server/libs/database/client';
import { createCompleteGitHubLogin } from '../controllers/completeGitHubLogin';
import type {
  CompleteGitHubLoginInput,
  CompleteGitHubLoginOutput,
} from '../controllers/completeGitHubLogin';
import { createCreateSession } from '../repositories/createSession';
import { createExchangeGitHubCode } from '../services/exchangeGitHubCode';
import { createFetchGitHubUser } from '../services/fetchGitHubUser';

export async function completeGitHubLogin(
  d1: D1Database,
  input: CompleteGitHubLoginInput,
): Promise<CompleteGitHubLoginOutput> {
  const db = createDatabaseClient(d1);
  const execute = createCompleteGitHubLogin({
    exchangeGitHubCode: createExchangeGitHubCode(),
    fetchGitHubUser: createFetchGitHubUser(),
    createSession: createCreateSession(db),
  });

  return execute(input);
}
