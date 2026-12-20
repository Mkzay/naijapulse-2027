export const PVC_STATUS_LIST = [
  'yes',
  'no',
  'not_registered',
  'dont_care',
] as const;

export type PvcStatus = (typeof PVC_STATUS_LIST)[number];

export interface VoteRequest {
  pvcStatus: PvcStatus;
  candidateId: string;
  stateCode?: string | null;
}

export interface UpdateVoteRequest {
  pvcStatus: PvcStatus;
  candidateId: string;
}

export interface CandidateInfo {
  id: string;
  partyAcronym: string;
  partyName: string;
  name: string;
  runningMate: string;
  badgeColor: string;
  isUndecided?: boolean;
  photoUrl?: string;
  partyLogoUrl?: string;
}

export interface CandidateMetric {
  id: string;
  partyAcronym: string;
  partyName: string;
  name: string;
  runningMate: string;
  badgeColor: string;
  isUndecided?: boolean;
  photoUrl?: string;
  partyLogoUrl?: string;
  total: number;
  pvcYes: number;
  pvcNo: number;
  pvcNotRegistered: number;
  pvcDontCare: number;
}

export interface StateMetric {
  code: string;
  name: string;
  total: number;
  pvcYes: number;
  pvcNo: number;
  pvcNotRegistered: number;
  pvcDontCare: number;
}

export interface LiveMetricsResponse {
  totalVotes: number;
  pvc: {
    yes: number;
    no: number;
    notRegistered: number;
    dontCare: number;
  };
  candidates: CandidateMetric[];
  states: StateMetric[];
  updatedAt: string;
}

export interface VoteResponse {
  ok: true;
  metrics: LiveMetricsResponse;
  recorded: {
    pvcStatus: PvcStatus;
    candidateId: string;
    stateCode: string | null;
    lastEditedDay?: string | null;
  };
}

export type ErrorCode =
  | 'INVALID_INPUT'
  | 'ALREADY_VOTED'
  | 'NO_VOTE_FOUND'
  | 'STALE_VOTE'
  | 'EDIT_LIMIT_REACHED'
  | 'RATE_LIMITED'
  | 'INTERNAL_ERROR';

export interface ErrorResponse {
  ok: false;
  code: ErrorCode;
  message: string;
}

export function isValidPvcStatus(value: unknown): value is PvcStatus {
  return (
    typeof value === 'string' &&
    (PVC_STATUS_LIST as readonly string[]).includes(value)
  );
}
