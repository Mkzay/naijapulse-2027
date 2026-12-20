import { Hono } from 'hono';
import { getCookie } from 'hono/cookie';
import { isValidCandidateId } from '../shared/candidates';
import { isValidStateCode } from '../shared/states';
import {
  isValidPvcStatus,
  type ErrorResponse,
  type VoteResponse,
} from '../shared/types';
import {
  VOTE_COOKIE_NAME,
  buildVoteCookieHeader,
  getClientIp,
  getUtcDayBucket,
  hashIpForDay,
  signVoteToken,
  verifyVoteToken,
} from './antiSpam';
import { readLiveMetrics, recordVoteAtomic } from './db';
import type { WorkerEnv } from './env';

const DEFAULT_MAX_VOTES_PER_IP_DAY = 5;
const DEV_FALLBACK_SECRET = 'naijapulse-2027-local-dev-secret-change-in-prod';
const METRICS_CACHE_TTL_SECONDS = 3;

function getCookieSecret(env: WorkerEnv): string {
  return env.COOKIE_SECRET && env.COOKIE_SECRET.length >= 16
    ? env.COOKIE_SECRET
    : DEV_FALLBACK_SECRET;
}

function getMaxVotesPerIpDay(env: WorkerEnv): number {
  const parsed = Number.parseInt(env.MAX_VOTES_PER_IP_DAY ?? '', 10);
  if (Number.isFinite(parsed) && parsed > 0 && parsed <= 1000) {
    return parsed;
  }
  return DEFAULT_MAX_VOTES_PER_IP_DAY;
}

function getEdgeCache(): Cache | null {
  try {
    const cacheStorage = globalThis.caches as unknown as
      | { default?: Cache }
      | undefined;
    return cacheStorage?.default ?? null;
  } catch {
    return null;
  }
}

function getMetricsCacheKey(requestUrl: string): Request {
  const url = new URL(requestUrl);
  return new Request(`${url.origin}/api/metrics`, { method: 'GET' });
}

function scheduleBackground(
  ctx: ExecutionContext | undefined,
  promise: Promise<unknown>,
): void {
  if (ctx && typeof ctx.waitUntil === 'function') {
    ctx.waitUntil(promise);
  }
}

export function createApp(): Hono<{ Bindings: WorkerEnv }> {
  const app = new Hono<{ Bindings: WorkerEnv }>();

  app.get('/api/health', (c) => {
    return c.json({ ok: true, service: 'naijapulse-2027' });
  });

  app.get('/api/metrics', async (c) => {
    const bypassCache = c.req.query('fresh') === '1';
    const cache = getEdgeCache();
    const cacheKey = getMetricsCacheKey(c.req.url);

    if (cache && !bypassCache) {
      try {
        const cached = await cache.match(cacheKey);
        if (cached) {
          return cached;
        }
      } catch {
        // Cache API unavailable or threw; continue directly to D1.
      }
    }

    try {
      const metrics = await readLiveMetrics(c.env.DB);
      const response = c.json(metrics, 200, {
        'Cache-Control': bypassCache
          ? 'no-store'
          : `public, max-age=${METRICS_CACHE_TTL_SECONDS}`,
      });

      if (cache && !bypassCache) {
        let execCtx: ExecutionContext | undefined;
        try {
          execCtx = c.executionCtx;
        } catch {
          execCtx = undefined;
        }
        scheduleBackground(execCtx, cache.put(cacheKey, response.clone()));
      }

      return response;
    } catch (err) {
      console.error(
        JSON.stringify({
          event: 'metrics_error',
          message: err instanceof Error ? err.message : String(err),
        }),
      );
      const body: ErrorResponse = {
        ok: false,
        code: 'INTERNAL_ERROR',
        message: 'Could not load live numbers right now. Please try again shortly.',
      };
      return c.json(body, 500);
    }
  });

  app.post('/api/vote', async (c) => {
    const secret = getCookieSecret(c.env);
    const existingToken = getCookie(c, VOTE_COOKIE_NAME);

    if (await verifyVoteToken(existingToken, secret)) {
      const body: ErrorResponse = {
        ok: false,
        code: 'ALREADY_VOTED',
        message: "You've already stamped your pulse on this browser!",
      };
      return c.json(body, 409);
    }

    let rawBody: unknown;
    try {
      rawBody = await c.req.json();
    } catch {
      const body: ErrorResponse = {
        ok: false,
        code: 'INVALID_INPUT',
        message: 'Invalid JSON request body.',
      };
      return c.json(body, 400);
    }

    if (!rawBody || typeof rawBody !== 'object') {
      const body: ErrorResponse = {
        ok: false,
        code: 'INVALID_INPUT',
        message: 'Please choose your PVC status and a candidate.',
      };
      return c.json(body, 400);
    }

    const { pvcStatus, candidateId, stateCode } = rawBody as Record<
      string,
      unknown
    >;

    if (!isValidPvcStatus(pvcStatus)) {
      const body: ErrorResponse = {
        ok: false,
        code: 'INVALID_INPUT',
        message: 'Please pick a valid PVC option (yes, no, or dont_care).',
      };
      return c.json(body, 400);
    }

    if (!isValidCandidateId(candidateId)) {
      const body: ErrorResponse = {
        ok: false,
        code: 'INVALID_INPUT',
        message: 'Please choose a valid candidate from the 2027 ballot.',
      };
      return c.json(body, 400);
    }

    let normalizedState: string | null = null;
    if (stateCode !== undefined && stateCode !== null && stateCode !== '') {
      if (!isValidStateCode(stateCode)) {
        const body: ErrorResponse = {
          ok: false,
          code: 'INVALID_INPUT',
          message: 'Please choose a valid Nigerian state or Diaspora.',
        };
        return c.json(body, 400);
      }
      normalizedState = stateCode;
    }

    try {
      const clientIp = getClientIp(c.req.raw);
      const dayBucket = getUtcDayBucket();
      const ipHash = await hashIpForDay(clientIp, dayBucket, secret);
      const maxVotesPerIpDay = getMaxVotesPerIpDay(c.env);

      const { limited } = await recordVoteAtomic(c.env.DB, {
        pvcStatus,
        candidateId,
        stateCode: normalizedState,
        ipHash,
        dayBucket,
        maxVotesPerIpDay,
      });

      if (limited) {
        const body: ErrorResponse = {
          ok: false,
          code: 'RATE_LIMITED',
          message: 'Too many votes from this network today. Try again tomorrow!',
        };
        return c.json(body, 429);
      }

      const cache = getEdgeCache();
      if (cache) {
        let execCtx: ExecutionContext | undefined;
        try {
          execCtx = c.executionCtx;
        } catch {
          execCtx = undefined;
        }
        scheduleBackground(execCtx, cache.delete(getMetricsCacheKey(c.req.url)));
      }

      const metrics = await readLiveMetrics(c.env.DB);
      const token = await signVoteToken(pvcStatus, candidateId, secret);
      const cookieHeader = buildVoteCookieHeader(token, c.req.url);

      const responseBody: VoteResponse = {
        ok: true,
        metrics,
        recorded: {
          pvcStatus,
          candidateId,
          stateCode: normalizedState,
        },
      };

      return c.json(responseBody, 201, {
        'Set-Cookie': cookieHeader,
        'Cache-Control': 'no-store',
      });
    } catch (err) {
      console.error(
        JSON.stringify({
          event: 'vote_error',
          message: err instanceof Error ? err.message : String(err),
        }),
      );
      const body: ErrorResponse = {
        ok: false,
        code: 'INTERNAL_ERROR',
        message: 'Something went wrong stamping your vote. Please try again.',
      };
      return c.json(body, 500);
    }
  });

  app.all('*', (c) => {
    return c.env.ASSETS.fetch(c.req.raw);
  });

  return app;
}
