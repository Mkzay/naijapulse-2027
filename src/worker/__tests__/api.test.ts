import { describe, expect, it, beforeEach } from 'vitest';
import { createApp } from '../routes';
import type { WorkerEnv } from '../env';
import type { LiveMetricsResponse, VoteResponse } from '../../shared/types';
import { CANDIDATES } from '../../shared/candidates';

/**
 * Lightweight in-memory D1 test double that supports the exact parameterized
 * queries used by src/worker/db.ts.
 */
class FakeD1Database {
  private pvc = new Map<string, number>([
    ['yes', 0],
    ['no', 0],
    ['not_registered', 0],
    ['dont_care', 0],
  ]);
  private candidates = new Map<string, number>();
  private states = new Map<string, number>();
  private ipBuckets = new Map<string, number>();

  prepare(sql: string) {
    const db = this;
    let boundArgs: unknown[] = [];
    const stmt = {
      bind(...args: unknown[]) {
        boundArgs = args;
        return stmt;
      },
      async first<T = Record<string, unknown>>(): Promise<T | null> {
        const normalized = sql.replace(/\s+/g, ' ').trim();
        if (normalized.startsWith('SELECT count FROM ip_buckets')) {
          const [ipHash, dayBucket] = boundArgs as [string, string];
          const count = db.ipBuckets.get(`${ipHash}|${dayBucket}`);
          return count !== undefined ? ({ count } as T) : null;
        }
        return null;
      },
      async all<T = Record<string, unknown>>(): Promise<{ results: T[] }> {
        return db.executeQuery<T>(sql, boundArgs);
      },
      async run() {
        return db.executeQuery(sql, boundArgs);
      },
      _sql: sql,
      _getArgs: () => boundArgs,
    };
    return stmt;
  }

  async batch(statements: Array<{ _sql?: string; _getArgs?: () => unknown[] }>) {
    const results = [];
    for (const stmt of statements) {
      results.push(
        await this.executeQuery(stmt._sql ?? '', stmt._getArgs?.() ?? []),
      );
    }
    return results;
  }

  private async executeQuery<T>(
    sql: string,
    args: unknown[],
  ): Promise<{ results: T[]; success: boolean }> {
    const normalized = sql.replace(/\s+/g, ' ').trim();

    if (
      normalized.startsWith('CREATE TABLE') ||
      normalized.startsWith('INSERT OR IGNORE INTO pvc_counts')
    ) {
      return { results: [], success: true };
    }

    if (normalized === 'SELECT status, count FROM pvc_counts') {
      const results = Array.from(this.pvc.entries()).map(([status, count]) => ({
        status,
        count,
      })) as T[];
      return { results, success: true };
    }

    if (
      normalized ===
      'SELECT candidate_id, pvc_status, count FROM candidate_counts'
    ) {
      const results = Array.from(this.candidates.entries()).map(
        ([key, count]) => {
          const [candidate_id, pvc_status] = key.split('|');
          return { candidate_id, pvc_status, count };
        },
      ) as T[];
      return { results, success: true };
    }

    if (normalized === 'SELECT state_code, pvc_status, count FROM state_counts') {
      const results = Array.from(this.states.entries()).map(([key, count]) => {
        const [state_code, pvc_status] = key.split('|');
        return { state_code, pvc_status, count };
      }) as T[];
      return { results, success: true };
    }

    if (normalized.startsWith('INSERT INTO pvc_counts')) {
      const [status] = args as [string];
      this.pvc.set(status, (this.pvc.get(status) ?? 0) + 1);
      return { results: [], success: true };
    }

    if (normalized.startsWith('INSERT INTO candidate_counts')) {
      const [candidateId, pvcStatus] = args as [string, string];
      const key = `${candidateId}|${pvcStatus}`;
      this.candidates.set(key, (this.candidates.get(key) ?? 0) + 1);
      return { results: [], success: true };
    }

    if (normalized.startsWith('INSERT INTO state_counts')) {
      const [stateCode, pvcStatus] = args as [string, string];
      const key = `${stateCode}|${pvcStatus}`;
      this.states.set(key, (this.states.get(key) ?? 0) + 1);
      return { results: [], success: true };
    }

    if (normalized.startsWith('INSERT INTO ip_buckets')) {
      const [ipHash, dayBucket] = args as [string, string];
      const key = `${ipHash}|${dayBucket}`;
      this.ipBuckets.set(key, (this.ipBuckets.get(key) ?? 0) + 1);
      return { results: [], success: true };
    }

    throw new Error(`Unhandled SQL in FakeD1Database: ${normalized}`);
  }
}

function makeEnv(maxVotes = '5'): WorkerEnv {
  return {
    DB: new FakeD1Database() as unknown as D1Database,
    ASSETS: {
      fetch: async () => new Response('Not found', { status: 404 }),
    } as unknown as Fetcher,
    COOKIE_SECRET: 'test-cookie-secret-with-plenty-of-length-12345',
    MAX_VOTES_PER_IP_DAY: maxVotes,
  };
}

describe('NaijaPulse 2027 Worker API', () => {
  let app: ReturnType<typeof createApp>;
  let env: WorkerEnv;

  beforeEach(() => {
    app = createApp();
    env = makeEnv('5');
  });

  it('responds ok on GET /api/health', async () => {
    const res = await app.request('/api/health', {}, env);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toEqual({ ok: true, service: 'naijapulse-2027' });
  });

  it('returns all 18 INEC candidates plus undecided initialized to 0', async () => {
    const res = await app.request('/api/metrics', {}, env);
    expect(res.status).toBe(200);
    const body = (await res.json()) as LiveMetricsResponse;
    expect(body.totalVotes).toBe(0);
    expect(body.pvc).toEqual({
      yes: 0,
      no: 0,
      notRegistered: 0,
      dontCare: 0,
    });
    expect(body.candidates).toHaveLength(CANDIDATES.length);
    expect(body.candidates).toHaveLength(19);
    expect(body.states).toEqual([]);
  });

  it('records votes atomically, updates PVC and state breakdowns, and sets signed HttpOnly cookie', async () => {
    const res = await app.request(
      '/api/vote',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'CF-Connecting-IP': '102.89.1.1',
        },
        body: JSON.stringify({
          pvcStatus: 'yes',
          candidateId: 'ndc',
          stateCode: 'LA',
        }),
      },
      env,
    );

    expect(res.status).toBe(201);
    const setCookie = res.headers.get('Set-Cookie');
    expect(setCookie).toBeTruthy();
    expect(setCookie).toContain('naijapulse_voted=');
    expect(setCookie).toContain('HttpOnly');

    const body = (await res.json()) as VoteResponse;
    expect(body.ok).toBe(true);
    expect(body.metrics.totalVotes).toBe(1);
    expect(body.metrics.pvc).toEqual({
      yes: 1,
      no: 0,
      notRegistered: 0,
      dontCare: 0,
    });

    const ndc = body.metrics.candidates.find((c) => c.id === 'ndc');
    expect(ndc?.total).toBe(1);
    expect(ndc?.pvcYes).toBe(1);
    expect(ndc?.pvcNo).toBe(0);
    expect(ndc?.pvcNotRegistered).toBe(0);
    expect(ndc?.pvcDontCare).toBe(0);

    expect(body.metrics.states).toHaveLength(1);
    expect(body.metrics.states[0]).toEqual({
      code: 'LA',
      name: 'Lagos',
      total: 1,
      pvcYes: 1,
      pvcNo: 0,
      pvcNotRegistered: 0,
      pvcDontCare: 0,
    });
  });

  it('tracks PVC-vs-Non-PVC splits accurately across multiple voters', async () => {
    await app.request(
      '/api/vote',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'CF-Connecting-IP': '102.89.2.1',
        },
        body: JSON.stringify({
          pvcStatus: 'yes',
          candidateId: 'apc',
          stateCode: 'FCT',
        }),
      },
      env,
    );

    await app.request(
      '/api/vote',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'CF-Connecting-IP': '102.89.2.2',
        },
        body: JSON.stringify({
          pvcStatus: 'no',
          candidateId: 'apc',
          stateCode: 'FCT',
        }),
      },
      env,
    );

    await app.request(
      '/api/vote',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'CF-Connecting-IP': '102.89.2.3',
        },
        body: JSON.stringify({
          pvcStatus: 'not_registered',
          candidateId: 'apc',
          stateCode: 'FCT',
        }),
      },
      env,
    );

    await app.request(
      '/api/vote',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'CF-Connecting-IP': '102.89.2.4',
        },
        body: JSON.stringify({
          pvcStatus: 'dont_care',
          candidateId: 'undecided',
        }),
      },
      env,
    );

    const res = await app.request('/api/metrics?fresh=1', {}, env);
    const body = (await res.json()) as LiveMetricsResponse;

    expect(body.totalVotes).toBe(4);
    expect(body.pvc).toEqual({
      yes: 1,
      no: 1,
      notRegistered: 1,
      dontCare: 1,
    });

    const apcRow = body.candidates.find((c) => c.id === 'apc');
    expect(apcRow?.total).toBe(3);
    expect(apcRow?.pvcYes).toBe(1);
    expect(apcRow?.pvcNo).toBe(1);
    expect(apcRow?.pvcNotRegistered).toBe(1);

    const undecidedRow = body.candidates.find((c) => c.id === 'undecided');
    expect(undecidedRow?.total).toBe(1);
    expect(undecidedRow?.pvcDontCare).toBe(1);

    expect(body.states).toEqual([
      {
        code: 'FCT',
        name: 'FCT (Abuja)',
        total: 3,
        pvcYes: 1,
        pvcNo: 1,
        pvcNotRegistered: 1,
        pvcDontCare: 0,
      },
    ]);
  });

  it('rejects invalid pvcStatus, candidateId, and stateCode with 400', async () => {
    const badPvc = await app.request(
      '/api/vote',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pvcStatus: 'maybe', candidateId: 'apc' }),
      },
      env,
    );
    expect(badPvc.status).toBe(400);

    const badCandidate = await app.request(
      '/api/vote',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pvcStatus: 'yes', candidateId: 'ghost-party' }),
      },
      env,
    );
    expect(badCandidate.status).toBe(400);

    const badState = await app.request(
      '/api/vote',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pvcStatus: 'yes',
          candidateId: 'adc',
          stateCode: 'MARS',
        }),
      },
      env,
    );
    expect(badState.status).toBe(400);
  });

  it('blocks duplicate votes from a browser carrying a valid signed cookie with 409', async () => {
    const first = await app.request(
      '/api/vote',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'CF-Connecting-IP': '102.89.3.1',
        },
        body: JSON.stringify({ pvcStatus: 'yes', candidateId: 'adc' }),
      },
      env,
    );
    expect(first.status).toBe(201);
    const cookiePair = first.headers.get('Set-Cookie')!.split(';')[0]!;

    const second = await app.request(
      '/api/vote',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'CF-Connecting-IP': '102.89.3.2',
          Cookie: cookiePair,
        },
        body: JSON.stringify({ pvcStatus: 'no', candidateId: 'apc' }),
      },
      env,
    );
    expect(second.status).toBe(409);
    const errBody = await second.json();
    expect(errBody.code).toBe('ALREADY_VOTED');
  });

  it('ignores tampered cookies safely and enforces the 5-votes-per-IP-day cap with 429', async () => {
    const sharedIp = '197.210.55.9';

    // Forged cookie should still fail signature check and NOT crash
    const withForged = await app.request(
      '/api/vote',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'CF-Connecting-IP': sharedIp,
          Cookie: 'naijapulse_voted=v1.yes.apc.123456.nonce.invalidsignature',
        },
        body: JSON.stringify({ pvcStatus: 'yes', candidateId: 'pdp' }),
      },
      env,
    );
    expect(withForged.status).toBe(201);

    // Remaining 4 votes allowed from same shared IP
    for (let i = 0; i < 4; i += 1) {
      const okRes = await app.request(
        '/api/vote',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'CF-Connecting-IP': sharedIp,
          },
          body: JSON.stringify({ pvcStatus: 'no', candidateId: 'aac' }),
        },
        env,
      );
      expect(okRes.status).toBe(201);
    }

    // 6th vote from same IP on same UTC day must be rate-limited
    const blocked = await app.request(
      '/api/vote',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'CF-Connecting-IP': sharedIp,
        },
        body: JSON.stringify({ pvcStatus: 'yes', candidateId: 'apm' }),
      },
      env,
    );
    expect(blocked.status).toBe(429);
    const errBody = await blocked.json();
    expect(errBody.code).toBe('RATE_LIMITED');
  });

  it('serves personalized OG, X, and Snapchat preview cards on GET /s without leaking candidate pick by default', async () => {
    const res = await app.request(
      'https://naijapulse-2027.mkzay.workers.dev/s?pvc=yes&state=LA',
      {},
      env,
    );
    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Type')).toContain('text/html');
    const html = await res.text();
    expect(html).toContain('/og/pvc-yes.png');
    expect(html).toContain('PVC Ready!');
    expect(html).toContain('Repping Lagos');
    expect(html).toContain('summary_large_image');
    expect(html).toContain('snapchat:sticker');
    expect(html).not.toContain('Picked ');
  });

  it('includes candidate pick only when explicitly passed and safely escapes/ignores invalid params on GET /s', async () => {
    const withPick = await app.request(
      'https://naijapulse-2027.mkzay.workers.dev/s?pvc=no&pick=ndc',
      {},
      env,
    );
    expect(withPick.status).toBe(200);
    const withPickHtml = await withPick.text();
    expect(withPickHtml).toContain('/og/pvc-no.png');
    expect(withPickHtml).toContain('Peter Gregory Obi (NDC)');

    const withNotReg = await app.request(
      'https://naijapulse-2027.mkzay.workers.dev/s?pvc=not_registered',
      {},
      env,
    );
    expect(withNotReg.status).toBe(200);
    const withNotRegHtml = await withNotReg.text();
    expect(withNotRegHtml).toContain('/og/pvc-not-registered.png');
    expect(withNotRegHtml).toContain('Never Did PVC');

    const invalid = await app.request(
      'https://naijapulse-2027.mkzay.workers.dev/s?pvc=%3Cscript%3E&state=BAD&pick=BAD',
      {},
      env,
    );
    expect(invalid.status).toBe(200);
    const invalidHtml = await invalid.text();
    expect(invalidHtml).toContain('/og/default.png');
    expect(invalidHtml).not.toContain('<script>alert');
  });
});
