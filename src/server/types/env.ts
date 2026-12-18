export interface AppBindings {
  APP_ENV: 'development' | 'production';
  ASSETS: Fetcher;
  DB: D1Database;
  MEDIA: R2Bucket;
}

export interface AppEnv {
  Bindings: AppBindings;
}
