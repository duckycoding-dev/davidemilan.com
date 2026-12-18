export const SESSION_COOKIE_NAME = 'dm_session';
export const OAUTH_STATE_COOKIE_NAME = 'dm_oauth_state';
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days
export const OAUTH_STATE_TTL_SECONDS = 60 * 10; // 10 minutes

export interface SessionRecord {
  id: string;
  githubLogin: string;
  githubId: number;
  expiresAt: Date;
  createdAt: Date;
}

export interface GitHubIdentity {
  id: number;
  login: string;
}
