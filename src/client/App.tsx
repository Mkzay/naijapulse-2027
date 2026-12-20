import { useCallback, useState } from 'react';
import type {
  ErrorResponse,
  PvcStatus,
  VoteResponse,
} from '../shared/types';
import { TopCivicBar } from './components/TopCivicBar';
import { PvcStep } from './components/PvcStep';
import { BallotStep } from './components/BallotStep';
import { StampCelebration } from './components/StampCelebration';
import { LiveDashboard } from './components/LiveDashboard';
import { useLiveMetrics } from './hooks/useLiveMetrics';
import { useVoterState } from './hooks/useVoterState';

type AppStep = 'pvc' | 'ballot' | 'results';

export function App() {
  const { voteRecord, hasVoted, saveVote } = useVoterState();
  const {
    metrics,
    loading,
    error,
    isRefreshing,
    refresh,
    replaceMetrics,
    optimisticIncrement,
  } = useLiveMetrics();

  const [step, setStep] = useState<AppStep>(() =>
    hasVoted ? 'results' : 'pvc',
  );
  const [selectedPvc, setSelectedPvc] = useState<PvcStatus | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [showCelebration, setShowCelebration] = useState(false);

  const handleSelectPvc = useCallback((status: PvcStatus) => {
    setSelectedPvc(status);
    setSubmitError(null);
    setStep('ballot');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleSubmitVote = useCallback(
    async (payload: {
      pvcStatus: PvcStatus;
      candidateId: string;
      stateCode: string | null;
    }) => {
      setSubmitting(true);
      setSubmitError(null);

      try {
        const response = await fetch('/api/vote', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });

        const data = (await response.json()) as VoteResponse | ErrorResponse;

        if (!response.ok || !data.ok) {
          const errData = data as ErrorResponse;
          if (response.status === 409) {
            saveVote(payload);
            setStep('results');
            void refresh(true);
            return;
          }
          setSubmitError(
            errData.message ?? 'Could not record your vote. Please try again.',
          );
          return;
        }

        optimisticIncrement(payload);
        replaceMetrics(data.metrics);
        saveVote(data.recorded);
        setShowCelebration(true);
        setStep('results');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } catch {
        setSubmitError(
          'Network hiccup — check your connection and tap Stamp My Vote again.',
        );
      } finally {
        setSubmitting(false);
      }
    },
    [optimisticIncrement, refresh, replaceMetrics, saveVote],
  );

  const handleToggleView = useCallback(() => {
    if (hasVoted) {
      setStep('results');
      return;
    }
    setStep((prev) => (prev === 'results' ? 'pvc' : 'results'));
  }, [hasVoted]);

  const handleBrandClick = useCallback(() => {
    if (hasVoted) {
      setStep('results');
    } else {
      setStep('pvc');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [hasVoted]);

  return (
    <div className="sunlit-paper flex min-h-[100dvh] flex-col">
      <TopCivicBar
        totalVotes={metrics?.totalVotes ?? null}
        view={step === 'results' ? 'results' : 'vote'}
        hasVoted={hasVoted}
        onToggleView={handleToggleView}
        onBrandClick={handleBrandClick}
      />

      <main className="flex-1">
        {step === 'pvc' && (
          <PvcStep
            metrics={metrics}
            loading={loading}
            onSelect={handleSelectPvc}
            onViewResults={() => setStep('results')}
          />
        )}

        {step === 'ballot' && selectedPvc && (
          <BallotStep
            pvcStatus={selectedPvc}
            submitting={submitting}
            submitError={submitError}
            onChangePvc={() => {
              setSubmitError(null);
              setStep('pvc');
            }}
            onSubmit={handleSubmitVote}
          />
        )}

        {step === 'results' && (
          <LiveDashboard
            metrics={metrics}
            loading={loading}
            error={error}
            isRefreshing={isRefreshing}
            voteRecord={voteRecord}
            onRefresh={() => void refresh(true)}
            onGoVote={() => setStep('pvc')}
          />
        )}
      </main>

      <footer className="border-t border-[#008751]/15 bg-white/80 py-5 text-center text-xs font-medium text-[#3B5C4E]">
        <div className="mx-auto max-w-6xl px-4">
          <p>
            <strong className="text-[#0C3324]">NaijaPulse 2027</strong> · A fun,
            unofficial civic pulse for Nigeria&apos;s January 16, 2027 general
            election. Not affiliated with INEC.
          </p>
        </div>
      </footer>

      {showCelebration && (
        <StampCelebration onDone={() => setShowCelebration(false)} />
      )}
    </div>
  );
}
