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
      `INSERT OR IGNORE INTO pvc_counts (status, count) VALUES ('yes', 0), ('no', 0), ('not_registered', 0), ('dont_care', 0)`,
    ),
  ]);
  initializedDbs.add(db);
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
