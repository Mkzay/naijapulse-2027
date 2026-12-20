import { useCallback, useEffect, useRef, useState } from 'react';
import type { LiveMetricsResponse, PvcStatus } from '../../shared/types';

const ACTIVE_POLL_INTERVAL_MS = 15_000;
const IDLE_POLL_INTERVAL_MS = 45_000;
const ACTIVE_POLL_TICKS = 8; // ~2 minutes at 15s before backing off to 45s
const MIN_VISIBILITY_REFETCH_MS = 10_000;

interface OptimisticVote {
  pvcStatus: PvcStatus;
  candidateId: string;
  stateCode: string | null;
}

export function useLiveMetrics(enablePolling = true) {
  const [metrics, setMetrics] = useState<LiveMetricsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const mountedRef = useRef(true);
  const lastFetchedAtRef = useRef(0);
  const tickCountRef = useRef(0);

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
      lastFetchedAtRef.current = Date.now();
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

  // Fetch once on initial mount so Step 1 immediately displays real counts.
  useEffect(() => {
    mountedRef.current = true;
    void fetchMetrics(false);
    return () => {
      mountedRef.current = false;
    };
  }, [fetchMetrics]);

  // Adaptive background polling: only while viewing Live Results and tab is visible.
  useEffect(() => {
    if (!enablePolling) {
      return;
    }

    tickCountRef.current = 0;
    let timerId: number | undefined;

    const scheduleNext = () => {
      const delay =
        tickCountRef.current < ACTIVE_POLL_TICKS
          ? ACTIVE_POLL_INTERVAL_MS
          : IDLE_POLL_INTERVAL_MS;

      timerId = window.setTimeout(() => {
        if (!mountedRef.current) return;
        if (document.visibilityState === 'visible') {
          tickCountRef.current += 1;
          void fetchMetrics(false);
        }
        scheduleNext();
      }, delay);
    };

    const handleVisibility = () => {
      if (document.visibilityState !== 'visible') return;
      tickCountRef.current = 0;
      if (Date.now() - lastFetchedAtRef.current >= MIN_VISIBILITY_REFETCH_MS) {
        void fetchMetrics(false);
      }
      if (timerId !== undefined) {
        window.clearTimeout(timerId);
      }
      scheduleNext();
    };

    document.addEventListener('visibilitychange', handleVisibility);
    scheduleNext();

    return () => {
      if (timerId !== undefined) {
        window.clearTimeout(timerId);
      }
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [enablePolling, fetchMetrics]);

  const replaceMetrics = useCallback((fresh: LiveMetricsResponse) => {
    lastFetchedAtRef.current = Date.now();
    tickCountRef.current = 0;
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
