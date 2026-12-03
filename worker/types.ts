export interface Env {
  DB: D1Database;
  MEDIA_BUCKET: R2Bucket;
  SLIPS_BUCKET: R2Bucket;
  ASSETS?: Fetcher;
  SITE_URL?: string;
  ADMIN_BOOTSTRAP_USERNAME?: string;
  ADMIN_BOOTSTRAP_PASSWORD?: string;
}

export interface SessionInfo {
  sessionId: string;
  userType: 'admin' | 'customer';
  userId: number;
  csrfToken: string;
}
