import { z } from 'zod';

import { ExternalServiceError } from '@/server/libs/errors/domain-errors';
import type { GitHubIdentity } from '../types/auth';

const GitHubUserResponseSchema = z.object({
  id: z.number().int(),
  login: z.string().min(1),
});

export type FetchGitHubUser = (accessToken: string) => Promise<GitHubIdentity>;

export function createFetchGitHubUser(fetcher: typeof fetch = fetch): FetchGitHubUser {
  return async function fetchGitHubUser(accessToken) {
    const response = await fetcher('https://api.github.com/user', {
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${accessToken}`,
        'User-Agent': 'davidemilan.com',
      },
    });

    if (!response.ok) {
      throw new ExternalServiceError('GitHub API', {
        message: `GitHub user fetch failed with status ${response.status}`,
      });
    }

    const raw: unknown = await response.json();
    const parsed = GitHubUserResponseSchema.safeParse(raw);
    if (!parsed.success) {
      throw new ExternalServiceError('GitHub API', {
        message: 'GitHub user response was invalid',
      });
    }

    return parsed.data;
  };
}
