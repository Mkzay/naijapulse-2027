import { useCallback, useState } from 'react';
import type { PvcStatus } from '../../shared/types';
import { isValidPvcStatus } from '../../shared/types';
import { isValidCandidateId } from '../../shared/candidates';
import { isValidStateCode } from '../../shared/states';

const STORAGE_KEY = 'naijapulse_2027_vote';

export interface LocalVoteRecord {
  pvcStatus: PvcStatus;
  candidateId: string;
  stateCode: string | null;
  votedAt: string;
}

function readStoredVote(): LocalVoteRecord | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LocalVoteRecord>;
    if (
      !isValidPvcStatus(parsed.pvcStatus) ||
      !isValidCandidateId(parsed.candidateId)
    ) {
      return null;
    }
    const stateCode = isValidStateCode(parsed.stateCode)
      ? parsed.stateCode
      : null;
    return {
      pvcStatus: parsed.pvcStatus,
      candidateId: parsed.candidateId,
      stateCode,
      votedAt:
        typeof parsed.votedAt === 'string'
          ? parsed.votedAt
          : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export function useVoterState() {
  const [voteRecord, setVoteRecord] = useState<LocalVoteRecord | null>(() =>
    readStoredVote(),
  );

  const saveVote = useCallback(
    (record: {
      pvcStatus: PvcStatus;
      candidateId: string;
      stateCode: string | null;
    }) => {
      const fullRecord: LocalVoteRecord = {
        ...record,
        votedAt: new Date().toISOString(),
      };
      setVoteRecord(fullRecord);
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fullRecord));
      } catch {
        // Storage full or disabled; server cookie still protects repeat votes.
      }
    },
    [],
  );

  return {
    voteRecord,
    hasVoted: voteRecord !== null,
    saveVote,
  };
}
