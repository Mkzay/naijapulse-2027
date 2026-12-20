import { useCallback, useEffect, useState } from 'react';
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
  const { voteRecord, hasVoted, canEditToday, saveVote, markEditedToday } =
    useVoterState();
  const [step, setStep] = useState<AppStep>(() =>
    hasVoted ? 'results' : 'pvc',
  );
  const {
    metrics,
    loading,
    error,
    refresh,
    replaceMetrics,
    optimisticIncrement,
  } = useLiveMetrics(step === 'results');
  const [selectedPvc, setSelectedPvc] = useState<PvcStatus | null>(null);
  const [isEditingVote, setIsEditingVote] = useState(false);
  const [editNotice, setEditNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [showCelebration, setShowCelebration] = useState(false);

  useEffect(() => {
    if (!editNotice) return;
    const timer = window.setTimeout(() => setEditNotice(null), 5000);
    return () => window.clearTimeout(timer);
  }, [editNotice]);

  const handleSelectPvc = useCallback((status: PvcStatus) => {
    setSelectedPvc(status);
    setSubmitError(null);
    setStep('ballot');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleStartEditVote = useCallback(() => {
    if (!voteRecord || !canEditToday) return;
    setEditNotice(null);
    setSubmitError(null);
    setIsEditingVote(true);
    setSelectedPvc(voteRecord.pvcStatus);
    setStep('pvc');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [canEditToday, voteRecord]);

  const handleCancelEditVote = useCallback(() => {
    setIsEditingVote(false);
    setSubmitError(null);
    setStep('results');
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
        if (isEditingVote) {
          const response = await fetch('/api/vote', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              pvcStatus: payload.pvcStatus,
              candidateId: payload.candidateId,
            }),
          });

          const data = (await response.json()) as VoteResponse | ErrorResponse;

          if (!response.ok || !data.ok) {
            const errData = data as ErrorResponse;
            if (response.status === 429 && errData.code === 'EDIT_LIMIT_REACHED') {
              markEditedToday();
              setSubmitError(errData.message);
              return;
            }
            setSubmitError(
              errData.message ?? 'Could not update your vote. Please try again.',
            );
            return;
          }

          replaceMetrics(data.metrics);
          saveVote(data.recorded);
          setIsEditingVote(false);
          setStep('results');
          setEditNotice(
            'Vote updated! Your pulse and share card now show your new choice.',
          );
          window.scrollTo({ top: 0, behavior: 'smooth' });
          return;
        }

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
          isEditingVote
            ? 'Network hiccup — check your connection and tap Update My Vote again.'
            : 'Network hiccup — check your connection and tap Stamp My Vote again.',
        );
      } finally {
        setSubmitting(false);
      }
    },
    [
      isEditingVote,
      markEditedToday,
      optimisticIncrement,
      refresh,
      replaceMetrics,
      saveVote,
    ],
  );

  const handleToggleView = useCallback(() => {
    setEditNotice(null);
    if (hasVoted) {
      setIsEditingVote(false);
      setStep('results');
      return;
    }
    setStep((prev) => (prev === 'results' ? 'pvc' : 'results'));
  }, [hasVoted]);

  const handleBrandClick = useCallback(() => {
    setEditNotice(null);
    if (hasVoted) {
      setIsEditingVote(false);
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

      <main className="flex flex-1 flex-col">
        {step === 'pvc' && (
          <PvcStep
            metrics={metrics}
            loading={loading}
            isEditing={isEditingVote}
            currentPvcStatus={isEditingVote ? (voteRecord?.pvcStatus ?? null) : null}
            onCancelEdit={handleCancelEditVote}
            onSelect={handleSelectPvc}
            onViewResults={() => {
              setIsEditingVote(false);
              setStep('results');
            }}
          />
        )}

        {step === 'ballot' && selectedPvc && (
          <BallotStep
            pvcStatus={selectedPvc}
            submitting={submitting}
            submitError={submitError}
            isEditing={isEditingVote}
            initialCandidateId={
              isEditingVote ? (voteRecord?.candidateId ?? null) : null
            }
            lockedStateCode={
              isEditingVote ? (voteRecord?.stateCode ?? null) : null
            }
            onCancelEdit={handleCancelEditVote}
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
            voteRecord={voteRecord}
            canEditToday={canEditToday}
            editNotice={editNotice}
            onEditVote={handleStartEditVote}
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
