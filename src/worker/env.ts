export interface WorkerEnv {
  DB: D1Database;
  ASSETS: Fetcher;
  COOKIE_SECRET?: string;
  MAX_VOTES_PER_IP_DAY?: string;
}
