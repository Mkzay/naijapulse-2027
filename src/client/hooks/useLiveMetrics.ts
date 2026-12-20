import { useCallback, useEffect, useRef, useState } from 'react';
import type { LiveMetricsResponse, PvcStatus } from '../../shared/types';

const POLL_INTERVAL_MS = 4000;

interface OptimisticVote {
  pvcStatus: PvcStatus;
  candidateId: string;
  stateCode: string | null;
}

export function useLiveMetrics() {
  const [metrics, setMetrics] = useState<LiveMetricsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const mountedRef = useRef(true);

  const fetchMetrics = useCallback(async (fresh = false) => {
    if (!mountedRef.current) return;
    setIsRefreshing(true);
    try {
      const url = fresh ? '/api/metrics?fresh=1' : '/api/metrics';
      const response = await fetch(url, {
        headers: { Accept: 'application/json' },
      });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const data = (await response.json()) as LiveMetricsResponse;
      if (!mountedRef.current) return;
      setMetrics(data);
      setError(null);
    } catch {
      if (!mountedRef.current) return;
      setError('Having trouble loading live numbers right now.');
    } finally {
      if (mountedRef.current) {
        setLoading(false);
        setIsRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    void fetchMetrics(false);

    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void fetchMetrics(false);
      }
    }, POLL_INTERVAL_MS);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void fetchMetrics(false);
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      mountedRef.current = false;
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [fetchMetrics]);

  const replaceMetrics = useCallback((fresh: LiveMetricsResponse) => {
    setMetrics(fresh);
    setError(null);
    setLoading(false);
  }, []);

  const optimisticIncrement = useCallback((vote: OptimisticVote) => {
    setMetrics((prev) => {
      if (!prev) return prev;
      const pvc = { ...prev.pvc };
      if (vote.pvcStatus === 'yes') pvc.yes += 1;
      else if (vote.pvcStatus === 'no') pvc.no += 1;
      else if (vote.pvcStatus === 'not_registered') pvc.notRegistered += 1;
      else pvc.dontCare += 1;

      const candidates = prev.candidates.map((candidate) => {
        if (candidate.id !== vote.candidateId) return candidate;
        return {
          ...candidate,
          total: candidate.total + 1,
          pvcYes: candidate.pvcYes + (vote.pvcStatus === 'yes' ? 1 : 0),
          pvcNo: candidate.pvcNo + (vote.pvcStatus === 'no' ? 1 : 0),
          pvcNotRegistered:
            candidate.pvcNotRegistered +
            (vote.pvcStatus === 'not_registered' ? 1 : 0),
          pvcDontCare:
            candidate.pvcDontCare + (vote.pvcStatus === 'dont_care' ? 1 : 0),
        };
      });

      return {
        ...prev,
        totalVotes: prev.totalVotes + 1,
        pvc,
        candidates,
        updatedAt: new Date().toISOString(),
      };
    });
  }, []);

  return {
    metrics,
    loading,
    error,
    isRefreshing,
    refresh: fetchMetrics,
    replaceMetrics,
    optimisticIncrement,
  };
}
