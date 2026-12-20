import { CANDIDATES } from '../shared/candidates';
import { NIGERIAN_LOCATIONS } from '../shared/states';
import type {
  CandidateMetric,
  LiveMetricsResponse,
  PvcStatus,
  StateMetric,
} from '../shared/types';

interface PvcRow {
  status: string;
  count: number;
}

interface CandidateRow {
  candidate_id: string;
  pvc_status: string;
  count: number;
}

interface StateRow {
  state_code: string;
  pvc_status: string;
  count: number;
}

interface IpBucketRow {
  count: number;
}

interface VoteRevisionRow {
  revision: number;
  last_edit_day: string | null;
}

const initializedDbs = new WeakSet<D1Database>();

export async function ensureSchema(db: D1Database): Promise<void> {
  if (initializedDbs.has(db)) {
    return;
  }
  await db.batch([
    db.prepare(
      `CREATE TABLE IF NOT EXISTS pvc_counts (
        status TEXT PRIMARY KEY,
        count INTEGER NOT NULL DEFAULT 0
      )`,
    ),
    db.prepare(
      `CREATE TABLE IF NOT EXISTS candidate_counts (
        candidate_id TEXT NOT NULL,
        pvc_status TEXT NOT NULL,
        count INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY (candidate_id, pvc_status)
      )`,
    ),
    db.prepare(
      `CREATE TABLE IF NOT EXISTS state_counts (
        state_code TEXT NOT NULL,
        pvc_status TEXT NOT NULL,
        count INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY (state_code, pvc_status)
      )`,
    ),
    db.prepare(
      `CREATE TABLE IF NOT EXISTS ip_buckets (
        ip_hash TEXT NOT NULL,
        day_bucket TEXT NOT NULL,
        count INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY (ip_hash, day_bucket)
      )`,
    ),
    db.prepare(
      `CREATE TABLE IF NOT EXISTS vote_revisions (
        vote_id TEXT PRIMARY KEY,
        revision INTEGER NOT NULL DEFAULT 1,
        last_edit_day TEXT
      )`,
    ),
    db.prepare(
      `INSERT OR IGNORE INTO pvc_counts (status, count) VALUES ('yes', 0), ('no', 0), ('not_registered', 0), ('dont_care', 0)`,
    ),
  ]);
  initializedDbs.add(db);
}

export async function readTotalVotes(db: D1Database): Promise<number> {
  await ensureSchema(db);
  const row = await db
    .prepare('SELECT COALESCE(SUM(count), 0) AS total FROM pvc_counts')
    .first<{ total: number }>();
  return Number(row?.total) || 0;
}

export async function readLiveMetrics(
  db: D1Database,
): Promise<LiveMetricsResponse> {
  await ensureSchema(db);

  const [pvcResult, candidateResult, stateResult] = await db.batch([
    db.prepare('SELECT status, count FROM pvc_counts'),
    db.prepare('SELECT candidate_id, pvc_status, count FROM candidate_counts'),
    db.prepare('SELECT state_code, pvc_status, count FROM state_counts'),
  ]);

  const pvc = { yes: 0, no: 0, notRegistered: 0, dontCare: 0 };
  for (const row of (pvcResult?.results ?? []) as PvcRow[]) {
    const count = Number(row.count) || 0;
    if (row.status === 'yes') pvc.yes = count;
    else if (row.status === 'no') pvc.no = count;
    else if (row.status === 'not_registered') pvc.notRegistered = count;
    else if (row.status === 'dont_care') pvc.dontCare = count;
  }

  const candidateTotals = new Map<string, CandidateMetric>(
    CANDIDATES.map((candidate) => [
      candidate.id,
      {
        id: candidate.id,
        partyAcronym: candidate.partyAcronym,
        partyName: candidate.partyName,
        name: candidate.name,
        runningMate: candidate.runningMate,
        badgeColor: candidate.badgeColor,
        isUndecided: candidate.isUndecided,
        photoUrl: candidate.photoUrl,
        partyLogoUrl: candidate.partyLogoUrl,
        total: 0,
        pvcYes: 0,
        pvcNo: 0,
        pvcNotRegistered: 0,
        pvcDontCare: 0,
      },
    ]),
  );

  for (const row of (candidateResult?.results ?? []) as CandidateRow[]) {
    const entry = candidateTotals.get(row.candidate_id);
    if (!entry) continue;
    const count = Number(row.count) || 0;
    if (row.pvc_status === 'yes') entry.pvcYes += count;
    else if (row.pvc_status === 'no') entry.pvcNo += count;
    else if (row.pvc_status === 'not_registered') entry.pvcNotRegistered += count;
    else if (row.pvc_status === 'dont_care') entry.pvcDontCare += count;
    entry.total =
      entry.pvcYes + entry.pvcNo + entry.pvcNotRegistered + entry.pvcDontCare;
  }

  const stateTotals = new Map<string, StateMetric>(
    NIGERIAN_LOCATIONS.map((loc) => [
      loc.code,
      {
        code: loc.code,
        name: loc.name,
        total: 0,
        pvcYes: 0,
        pvcNo: 0,
        pvcNotRegistered: 0,
        pvcDontCare: 0,
      },
    ]),
  );

  for (const row of (stateResult?.results ?? []) as StateRow[]) {
    const entry = stateTotals.get(row.state_code);
    if (!entry) continue;
    const count = Number(row.count) || 0;
    if (row.pvc_status === 'yes') entry.pvcYes += count;
    else if (row.pvc_status === 'no') entry.pvcNo += count;
    else if (row.pvc_status === 'not_registered') entry.pvcNotRegistered += count;
    else if (row.pvc_status === 'dont_care') entry.pvcDontCare += count;
    entry.total =
      entry.pvcYes + entry.pvcNo + entry.pvcNotRegistered + entry.pvcDontCare;
  }

  const activeStates = Array.from(stateTotals.values())
    .filter((s) => s.total > 0)
    .sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));

  return {
    totalVotes: pvc.yes + pvc.no + pvc.notRegistered + pvc.dontCare,
    pvc,
    candidates: Array.from(candidateTotals.values()),
    states: activeStates,
    updatedAt: new Date().toISOString(),
  };
}

export interface RecordVoteInput {
  voteId: string;
  pvcStatus: PvcStatus;
  candidateId: string;
  stateCode: string | null;
  ipHash: string;
  dayBucket: string;
  maxVotesPerIpDay: number;
}

export async function recordVoteAtomic(
  db: D1Database,
  input: RecordVoteInput,
): Promise<{ limited: boolean }> {
  await ensureSchema(db);

  const existing = await db
    .prepare('SELECT count FROM ip_buckets WHERE ip_hash = ? AND day_bucket = ?')
    .bind(input.ipHash, input.dayBucket)
    .first<IpBucketRow>();

  const currentCount = Number(existing?.count) || 0;
  if (currentCount >= input.maxVotesPerIpDay) {
    return { limited: true };
  }

  const statements: D1PreparedStatement[] = [
    db
      .prepare(
        `INSERT INTO pvc_counts (status, count) VALUES (?, 1)
         ON CONFLICT(status) DO UPDATE SET count = count + 1`,
      )
      .bind(input.pvcStatus),
    db
      .prepare(
        `INSERT INTO candidate_counts (candidate_id, pvc_status, count) VALUES (?, ?, 1)
         ON CONFLICT(candidate_id, pvc_status) DO UPDATE SET count = count + 1`,
      )
      .bind(input.candidateId, input.pvcStatus),
    db
      .prepare(
        `INSERT INTO ip_buckets (ip_hash, day_bucket, count) VALUES (?, ?, 1)
         ON CONFLICT(ip_hash, day_bucket) DO UPDATE SET count = count + 1`,
      )
      .bind(input.ipHash, input.dayBucket),
    db
      .prepare(
        `INSERT INTO vote_revisions (vote_id, revision, last_edit_day) VALUES (?, 1, NULL)`,
      )
      .bind(input.voteId),
  ];

  if (input.stateCode) {
    statements.push(
      db
        .prepare(
          `INSERT INTO state_counts (state_code, pvc_status, count) VALUES (?, ?, 1)
           ON CONFLICT(state_code, pvc_status) DO UPDATE SET count = count + 1`,
        )
        .bind(input.stateCode, input.pvcStatus),
    );
  }

  await db.batch(statements);
  return { limited: false };
}

export interface UpdateVoteInput {
  voteId: string;
  expectedRevision: number;
  oldPvcStatus: PvcStatus;
  oldCandidateId: string;
  stateCode: string | null;
  newPvcStatus: PvcStatus;
  newCandidateId: string;
  todayBucket: string;
}

export type UpdateVoteResult =
  | { status: 'stale_token' }
  | { status: 'edit_limit_reached' }
  | { status: 'unchanged'; newRevision: number; lastEditDay: string | null }
  | { status: 'updated'; newRevision: number; lastEditDay: string };

export async function updateVoteAtomic(
  db: D1Database,
  input: UpdateVoteInput,
): Promise<UpdateVoteResult> {
  await ensureSchema(db);

  const row = await db
    .prepare('SELECT revision, last_edit_day FROM vote_revisions WHERE vote_id = ?')
    .bind(input.voteId)
    .first<VoteRevisionRow>();

  if (!row || Number(row.revision) !== input.expectedRevision) {
    return { status: 'stale_token' };
  }

  if (row.last_edit_day === input.todayBucket) {
    return { status: 'edit_limit_reached' };
  }

  if (
    input.oldPvcStatus === input.newPvcStatus &&
    input.oldCandidateId === input.newCandidateId
  ) {
    return {
      status: 'unchanged',
      newRevision: input.expectedRevision,
      lastEditDay: row.last_edit_day ?? null,
    };
  }

  const lockResult = await db
    .prepare(
      `UPDATE vote_revisions
       SET revision = revision + 1, last_edit_day = ?
       WHERE vote_id = ? AND revision = ? AND (last_edit_day IS NULL OR last_edit_day != ?)`,
    )
    .bind(
      input.todayBucket,
      input.voteId,
      input.expectedRevision,
      input.todayBucket,
    )
    .run();

  if (Number(lockResult.meta?.changes ?? 0) !== 1) {
    const latest = await db
      .prepare(
        'SELECT revision, last_edit_day FROM vote_revisions WHERE vote_id = ?',
      )
      .bind(input.voteId)
      .first<VoteRevisionRow>();
    if (latest?.last_edit_day === input.todayBucket) {
      return { status: 'edit_limit_reached' };
    }
    return { status: 'stale_token' };
  }

  const statements: D1PreparedStatement[] = [];

  if (input.oldPvcStatus !== input.newPvcStatus) {
    statements.push(
      db
        .prepare('UPDATE pvc_counts SET count = MAX(0, count - 1) WHERE status = ?')
        .bind(input.oldPvcStatus),
      db
        .prepare(
          `INSERT INTO pvc_counts (status, count) VALUES (?, 1)
           ON CONFLICT(status) DO UPDATE SET count = count + 1`,
        )
        .bind(input.newPvcStatus),
    );
  }

  statements.push(
    db
      .prepare(
        'UPDATE candidate_counts SET count = MAX(0, count - 1) WHERE candidate_id = ? AND pvc_status = ?',
      )
      .bind(input.oldCandidateId, input.oldPvcStatus),
    db
      .prepare(
        `INSERT INTO candidate_counts (candidate_id, pvc_status, count) VALUES (?, ?, 1)
         ON CONFLICT(candidate_id, pvc_status) DO UPDATE SET count = count + 1`,
      )
      .bind(input.newCandidateId, input.newPvcStatus),
  );

  if (input.stateCode && input.oldPvcStatus !== input.newPvcStatus) {
    statements.push(
      db
        .prepare(
          'UPDATE state_counts SET count = MAX(0, count - 1) WHERE state_code = ? AND pvc_status = ?',
        )
        .bind(input.stateCode, input.oldPvcStatus),
      db
        .prepare(
          `INSERT INTO state_counts (state_code, pvc_status, count) VALUES (?, ?, 1)
           ON CONFLICT(state_code, pvc_status) DO UPDATE SET count = count + 1`,
        )
        .bind(input.stateCode, input.newPvcStatus),
    );
  }

  await db.batch(statements);
  return {
    status: 'updated',
    newRevision: input.expectedRevision + 1,
    lastEditDay: input.todayBucket,
  };
}
