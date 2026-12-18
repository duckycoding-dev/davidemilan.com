import { AuthenticationError, ForbiddenError } from '@/server/libs/errors/domain-errors';
import { generateRandomToken, sha256Hex, timingSafeEqualStrings } from '@/server/utils/crypto';
import type { CreateSession } from '../repositories/createSession';
import type { ExchangeGitHubCode } from '../services/exchangeGitHubCode';
import type { FetchGitHubUser } from '../services/fetchGitHubUser';
import { SESSION_TTL_SECONDS } from '../types/auth';

export interface CompleteGitHubLoginDeps {
  exchangeGitHubCode: ExchangeGitHubCode;
  fetchGitHubUser: FetchGitHubUser;
  createSession: CreateSession;
  now?: () => Date;
}

export interface CompleteGitHubLoginInput {
  code: string;
  state: string;
  expectedState: string;
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  allowedGitHubLogin: string;
}

export interface CompleteGitHubLoginOutput {
  rawSessionToken: string;
  githubLogin: string;
  githubId: number;
  expiresAt: Date;
}

export type CompleteGitHubLogin = (
  input: CompleteGitHubLoginInput,
) => Promise<CompleteGitHubLoginOutput>;

export function createCompleteGitHubLogin(deps: CompleteGitHubLoginDeps): CompleteGitHubLogin {
  const getNow = deps.now ?? (() => new Date());

  return async function completeGitHubLogin(input) {
    if (
      !input.state ||
      !input.expectedState ||
      !timingSafeEqualStrings(input.state, input.expectedState)
    ) {
      throw new AuthenticationError('Invalid OAuth state parameter', { showToClient: true });
    }

    const accessToken = await deps.exchangeGitHubCode({
      code: input.code,
      clientId: input.clientId,
      clientSecret: input.clientSecret,
      redirectUri: input.redirectUri,
    });

    const user = await deps.fetchGitHubUser(accessToken);

    if (user.login.toLowerCase() !== input.allowedGitHubLogin.toLowerCase()) {
      throw new ForbiddenError(`GitHub account "${user.login}" is not allowed to access admin`);
    }

    const rawSessionToken = generateRandomToken(32);
    const sessionId = await sha256Hex(rawSessionToken);
    const createdAt = getNow();
    const expiresAt = new Date(createdAt.getTime() + SESSION_TTL_SECONDS * 1000);

    await deps.createSession({
      id: sessionId,
      githubLogin: user.login,
      githubId: user.id,
      createdAt,
      expiresAt,
    });

    return {
      rawSessionToken,
      githubLogin: user.login,
      githubId: user.id,
      expiresAt,
    };
  };
}
