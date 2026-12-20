import { useCallback, useState } from 'react';
import type { PvcStatus } from '../../shared/types';
import { isValidPvcStatus } from '../../shared/types';
import { isValidCandidateId } from '../../shared/candidates';
import { isValidStateCode } from '../../shared/states';

const STORAGE_KEY = 'naijapulse_2027_vote';
const DAY_BUCKET_RE = /^\d{4}-\d{2}-\d{2}$/;

export function getUtcDayString(date: Date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

export interface LocalVoteRecord {
  pvcStatus: PvcStatus;
  candidateId: string;
  stateCode: string | null;
  votedAt: string;
  lastEditedDay?: string | null;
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
    const lastEditedDay =
      typeof parsed.lastEditedDay === 'string' &&
      DAY_BUCKET_RE.test(parsed.lastEditedDay)
        ? parsed.lastEditedDay
        : null;
    return {
      pvcStatus: parsed.pvcStatus,
      candidateId: parsed.candidateId,
      stateCode,
      votedAt:
        typeof parsed.votedAt === 'string'
          ? parsed.votedAt
          : new Date().toISOString(),
      lastEditedDay,
    };
  } catch {
    return null;
  }
}

function persistVoteRecord(record: LocalVoteRecord): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(record));
  } catch {
    // Storage full or disabled; server cookie still protects repeat votes.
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
      lastEditedDay?: string | null;
    }) => {
      const fullRecord: LocalVoteRecord = {
        pvcStatus: record.pvcStatus,
        candidateId: record.candidateId,
        stateCode: record.stateCode,
        votedAt: new Date().toISOString(),
        lastEditedDay: record.lastEditedDay ?? null,
      };
      setVoteRecord(fullRecord);
      persistVoteRecord(fullRecord);
    },
    [],
  );

  const markEditedToday = useCallback(() => {
    const today = getUtcDayString();
    setVoteRecord((prev) => {
      if (!prev) return prev;
      const updated: LocalVoteRecord = {
        ...prev,
        lastEditedDay: today,
      };
      persistVoteRecord(updated);
      return updated;
    });
  }, []);

  const canEditToday =
    voteRecord !== null && voteRecord.lastEditedDay !== getUtcDayString();

  return {
    voteRecord,
    hasVoted: voteRecord !== null,
    canEditToday,
    saveVote,
    markEditedToday,
  };
}
