import { z } from 'zod';

import { ExternalServiceError } from '@/server/libs/errors/domain-errors';

const GitHubTokenResponseSchema = z.object({
  access_token: z.string().min(1),
  token_type: z.string().optional(),
});

export interface ExchangeGitHubCodeInput {
  code: string;
  clientId: string;
  clientSecret: string;
  redirectUri: string;
}

export type ExchangeGitHubCode = (input: ExchangeGitHubCodeInput) => Promise<string>;

export function createExchangeGitHubCode(fetcher: typeof fetch = fetch): ExchangeGitHubCode {
  return async function exchangeGitHubCode(input) {
    const response = await fetcher('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        client_id: input.clientId,
        client_secret: input.clientSecret,
        code: input.code,
        redirect_uri: input.redirectUri,
      }),
    });

    if (!response.ok) {
      throw new ExternalServiceError('GitHub OAuth', {
        message: `GitHub token exchange failed with status ${response.status}`,
      });
    }

    const raw: unknown = await response.json();
    const parsed = GitHubTokenResponseSchema.safeParse(raw);
    if (!parsed.success) {
      throw new ExternalServiceError('GitHub OAuth', {
        message: 'GitHub token response did not include an access token',
      });
    }

    return parsed.data.access_token;
  };
}
