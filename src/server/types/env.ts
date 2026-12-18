export interface AdminSession {
  sessionId: string;
  githubLogin: string;
  githubId: number;
  expiresAt: Date;
}

export interface AppBindings {
  APP_ENV: 'development' | 'production';
  ALLOWED_GITHUB_LOGIN: string;
  SITE_URL: string;
  GITHUB_CLIENT_ID?: string;
  GITHUB_CLIENT_SECRET?: string;
  ASSETS: Fetcher;
  DB: D1Database;
  MEDIA: R2Bucket;
}

export interface AppVariables {
  session?: AdminSession;
}

export interface AppEnv {
  Bindings: AppBindings;
  Variables: AppVariables;
}
