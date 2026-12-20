import { Hono } from 'hono';
import { getCookie } from 'hono/cookie';
import { CANDIDATE_MAP, isValidCandidateId } from '../shared/candidates';
import { STATE_MAP, isValidStateCode } from '../shared/states';
import {
  isValidPvcStatus,
  type ErrorResponse,
  type VoteResponse,
} from '../shared/types';
import {
  VOTE_COOKIE_NAME,
  buildVoteCookieHeader,
  generateVoteId,
  getClientIp,
  getUtcDayBucket,
  hashIpForDay,
  isTrustedProxyHost,
  signVoteTokenV2,
  verifyAndParseVoteToken,
  verifyVoteToken,
} from './antiSpam';
import { readLiveMetrics, recordVoteAtomic, updateVoteAtomic } from './db';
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

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function resolvePublicOrigin(request: Request): string {
  const forwardedHost = request.headers
    .get('x-forwarded-host')
    ?.split(',')[0]
    ?.trim()
    .toLowerCase();
  if (isTrustedProxyHost(forwardedHost)) {
    return `https://${forwardedHost}`;
  }
  return new URL(request.url).origin;
}

export function createApp(): Hono<{ Bindings: WorkerEnv }> {
  const app = new Hono<{ Bindings: WorkerEnv }>();

  app.get('/api/health', (c) => {
    return c.json({ ok: true, service: 'naijapulse-2027' });
  });

  app.get('/s', async (c) => {
    const rawPvc = c.req.query('pvc');
    const rawState = c.req.query('state');
    const rawPick = c.req.query('pick');

    const pvc = isValidPvcStatus(rawPvc) ? rawPvc : null;
    const state = isValidStateCode(rawState) ? STATE_MAP.get(rawState) ?? null : null;
    const pick = isValidCandidateId(rawPick) ? CANDIDATE_MAP.get(rawPick) ?? null : null;

    let totalVotes = 0;
    try {
      const metrics = await readLiveMetrics(c.env.DB);
      totalVotes = metrics.totalVotes;
    } catch {
      totalVotes = 0;
    }

    let title = 'NaijaPulse 2027 — Do You Have Your PVC?';
    let imagePath = '/og/default.png';
    if (pvc === 'yes') {
      title = 'PVC Ready! I Checked In on NaijaPulse 2027';
      imagePath = '/og/pvc-yes.png';
    } else if (pvc === 'no') {
      title = 'No PVC Yet — I Checked In on NaijaPulse 2027';
      imagePath = '/og/pvc-no.png';
    } else if (pvc === 'not_registered') {
      title = 'Never Did PVC — I Checked In on NaijaPulse 2027';
      imagePath = '/og/pvc-not-registered.png';
    } else if (pvc === 'dont_care') {
      title = 'Just Vibing — I Checked In on NaijaPulse 2027';
      imagePath = '/og/pvc-vibes.png';
    }

    const parts: string[] = [];
    if (state) parts.push(`Repping ${state.name}`);
    if (pick) {
      parts.push(
        pick.isUndecided
          ? 'Picked Undecided / None'
          : `Picked ${pick.name} (${pick.partyAcronym})`,
      );
    }
    if (totalVotes > 0) {
      parts.push(
        `Join ${totalVotes.toLocaleString('en-NG')} ${totalVotes === 1 ? 'Nigerian' : 'Nigerians'} on the live Jan 16, 2027 election pulse!`,
      );
    } else {
      parts.push(
        "Check in your PVC status and see Nigeria's live Jan 16, 2027 presidential pulse across all 18 INEC parties!",
      );
    }
    const description = parts.join(' • ');

    const url = new URL(c.req.url);
    const origin = resolvePublicOrigin(c.req.raw);
    const shareUrl = `${origin}${url.pathname}${url.search}`;
    const imageUrl = `${origin}${imagePath}`;
    const stickerUrl = `${origin}/og/sticker.png`;

    const safeTitle = escapeHtml(title);
    const safeDesc = escapeHtml(description);
    const safeShareUrl = escapeHtml(shareUrl);
    const safeImageUrl = escapeHtml(imageUrl);
    const safeStickerUrl = escapeHtml(stickerUrl);

    const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${safeTitle}</title>
    <meta name="description" content="${safeDesc}" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="NaijaPulse 2027" />
    <meta property="og:url" content="${safeShareUrl}" />
    <meta property="og:title" content="${safeTitle}" />
    <meta property="og:description" content="${safeDesc}" />
    <meta property="og:image" content="${safeImageUrl}" />
    <meta property="og:image:secure_url" content="${safeImageUrl}" />
    <meta property="og:image:type" content="image/png" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="${safeTitle}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${safeTitle}" />
    <meta name="twitter:description" content="${safeDesc}" />
    <meta name="twitter:image" content="${safeImageUrl}" />
    <meta property="snapchat:sticker" content="${safeStickerUrl}" />
    <meta http-equiv="refresh" content="0;url=/" />
    <style>
      body { font-family: system-ui, -apple-system, sans-serif; background: #f8faf8; color: #0c3324; display: flex; min-height: 100vh; align-items: center; justify-content: center; margin: 0; padding: 24px; text-align: center; }
      a { display: inline-block; margin-top: 14px; background: #008751; color: #fff; text-decoration: none; font-weight: 700; padding: 12px 24px; border-radius: 999px; }
    </style>
  </head>
  <body>
    <main>
      <h1>${safeTitle}</h1>
      <p>${safeDesc}</p>
      <a href="/">Open NaijaPulse 2027</a>
    </main>
    <script>window.location.replace("/");</script>
  </body>
</html>`;

    return c.html(html, 200, {
      'Cache-Control': 'public, max-age=60',
      Vary: 'X-Forwarded-Host',
    });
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
        message:
          'Please pick a valid PVC option (yes, no, not_registered, or dont_care).',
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

      const voteId = generateVoteId();
      const { limited } = await recordVoteAtomic(c.env.DB, {
        voteId,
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
      const token = await signVoteTokenV2(
        {
          voteId,
          revision: 1,
          pvcStatus,
          candidateId,
          stateCode: normalizedState,
          lastEditDay: null,
        },
        secret,
      );
      const cookieHeader = buildVoteCookieHeader(token, c.req.url);

      const responseBody: VoteResponse = {
        ok: true,
        metrics,
        recorded: {
          pvcStatus,
          candidateId,
          stateCode: normalizedState,
          lastEditedDay: null,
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

  app.put('/api/vote', async (c) => {
    const secret = getCookieSecret(c.env);
    const existingToken = getCookie(c, VOTE_COOKIE_NAME);
    const parsed = await verifyAndParseVoteToken(existingToken, secret);

    if (!parsed || parsed.version !== 'v2' || !parsed.voteId) {
      const body: ErrorResponse = {
        ok: false,
        code: 'NO_VOTE_FOUND',
        message: "We couldn't find your previous vote on this browser.",
      };
      return c.json(body, 401);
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
        message: 'Please choose your updated PVC status and candidate.',
      };
      return c.json(body, 400);
    }

    const { pvcStatus, candidateId } = rawBody as Record<string, unknown>;

    if (!isValidPvcStatus(pvcStatus)) {
      const body: ErrorResponse = {
        ok: false,
        code: 'INVALID_INPUT',
        message:
          'Please pick a valid PVC option (yes, no, not_registered, or dont_care).',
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

    try {
      const result = await updateVoteAtomic(c.env.DB, {
        voteId: parsed.voteId,
        expectedRevision: parsed.revision,
        oldPvcStatus: parsed.pvcStatus,
        oldCandidateId: parsed.candidateId,
        stateCode: parsed.stateCode,
        newPvcStatus: pvcStatus,
        newCandidateId: candidateId,
        todayBucket: getUtcDayBucket(),
      });

      if (result.status === 'stale_token') {
        const body: ErrorResponse = {
          ok: false,
          code: 'STALE_VOTE',
          message:
            'Your saved vote session is out of date. Please refresh the page.',
        };
        return c.json(body, 409);
      }

      if (result.status === 'edit_limit_reached') {
        const body: ErrorResponse = {
          ok: false,
          code: 'EDIT_LIMIT_REACHED',
          message:
            "You've already changed your vote today. You can update it again tomorrow!",
        };
        return c.json(body, 429);
      }

      if (result.status === 'updated') {
        const cache = getEdgeCache();
        if (cache) {
          let execCtx: ExecutionContext | undefined;
          try {
            execCtx = c.executionCtx;
          } catch {
            execCtx = undefined;
          }
          scheduleBackground(
            execCtx,
            cache.delete(getMetricsCacheKey(c.req.url)),
          );
        }
      }

      const metrics = await readLiveMetrics(c.env.DB);
      const token = await signVoteTokenV2(
        {
          voteId: parsed.voteId,
          revision: result.newRevision,
          pvcStatus,
          candidateId,
          stateCode: parsed.stateCode,
          lastEditDay: result.lastEditDay,
        },
        secret,
      );
      const cookieHeader = buildVoteCookieHeader(token, c.req.url);

      const responseBody: VoteResponse = {
        ok: true,
        metrics,
        recorded: {
          pvcStatus,
          candidateId,
          stateCode: parsed.stateCode,
          lastEditedDay: result.lastEditDay,
        },
      };

      return c.json(responseBody, 200, {
        'Set-Cookie': cookieHeader,
        'Cache-Control': 'no-store',
      });
    } catch (err) {
      console.error(
        JSON.stringify({
          event: 'vote_update_error',
          message: err instanceof Error ? err.message : String(err),
        }),
      );
      const body: ErrorResponse = {
        ok: false,
        code: 'INTERNAL_ERROR',
        message: 'Something went wrong updating your vote. Please try again.',
      };
      return c.json(body, 500);
    }
  });

  app.all('*', (c) => {
    return c.env.ASSETS.fetch(c.req.raw);
  });

  return app;
}
