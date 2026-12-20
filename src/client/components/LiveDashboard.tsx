import { useMemo, useState } from 'react';
import {
  ArrowsClockwise,
  CheckCircle,
  MapPin,
  Trophy,
  WarningCircle,
} from '@phosphor-icons/react';
import type { CandidateMetric, LiveMetricsResponse } from '../../shared/types';
import type { LocalVoteRecord } from '../hooks/useVoterState';
import { AnimatedNumber } from './AnimatedNumber';
import { CandidateAvatar, PartyLogoBadge } from './CandidateIdentity';
import { ShareBadgeCard } from './ShareBadgeCard';

type FilterMode = 'all' | 'pvc_yes' | 'non_pvc';

interface LiveDashboardProps {
  metrics: LiveMetricsResponse | null;
  loading: boolean;
  error: string | null;
  isRefreshing: boolean;
  voteRecord: LocalVoteRecord | null;
  onRefresh: () => void;
  onGoVote: () => void;
}

function getCandidateCount(
  candidate: CandidateMetric,
  filter: FilterMode,
): number {
  if (filter === 'pvc_yes') return candidate.pvcYes;
  if (filter === 'non_pvc') return candidate.pvcNo + candidate.pvcDontCare;
  return candidate.total;
}

export function LiveDashboard({
  metrics,
  loading,
  error,
  isRefreshing,
  voteRecord,
  onRefresh,
  onGoVote,
}: LiveDashboardProps) {
  const [filter, setFilter] = useState<FilterMode>('all');
  const [showAllBallot, setShowAllBallot] = useState(false);

  const totalVotes = metrics?.totalVotes ?? 0;
  const pvcYes = metrics?.pvc.yes ?? 0;
  const pvcNo = metrics?.pvc.no ?? 0;
  const pvcDontCare = metrics?.pvc.dontCare ?? 0;

  const pct = (value: number, denom: number) =>
    denom > 0 ? Math.round((value / denom) * 100) : 0;

  const filteredTotal = useMemo(() => {
    if (filter === 'pvc_yes') return pvcYes;
    if (filter === 'non_pvc') return pvcNo + pvcDontCare;
    return totalVotes;
  }, [filter, pvcYes, pvcNo, pvcDontCare, totalVotes]);

  const rankedCandidates = useMemo(() => {
    if (!metrics) return [];
    return [...metrics.candidates]
      .map((candidate) => ({
        candidate,
        count: getCandidateCount(candidate, filter),
      }))
      .sort(
        (a, b) =>
          b.count - a.count ||
          a.candidate.partyAcronym.localeCompare(b.candidate.partyAcronym),
      );
  }, [metrics, filter]);

  const visibleCandidates = useMemo(() => {
    if (showAllBallot) return rankedCandidates;
    const withVotes = rankedCandidates.filter((item) => item.count > 0);
    if (withVotes.length >= 6) return withVotes;
    return rankedCandidates.slice(0, 6);
  }, [rankedCandidates, showAllBallot]);

  const hiddenZeroCount = rankedCandidates.length - visibleCandidates.length;

  return (
    <section className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-7 sm:px-6 sm:py-9">
      {/* Header row */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-[#008751]/25 bg-[#E8F8F0] px-3 py-1 text-xs font-bold text-[#005A35]">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#008751] opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[#008751]" />
            </span>
            <span>Live · updates every 5s</span>
          </div>
          <h1 className="font-display mt-3 text-3xl font-extrabold tracking-tight text-[#0C3324] sm:text-4xl">
            Nigeria 2027 Live Pulse
          </h1>
          <p className="mt-1 text-sm text-[#3B5C4E] sm:text-base">
            Real-time PVC check-ins and unofficial presidential picks across all
            18 INEC parties.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {!voteRecord && (
            <button
              type="button"
              onClick={onGoVote}
              className="btn-stamp-primary inline-flex items-center gap-1.5 rounded-full bg-[#008751] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#007043] whitespace-nowrap cursor-pointer"
            >
              <span>Add Your Pulse</span>
            </button>
          )}
          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#0C3324]/15 bg-white px-4 py-2.5 text-sm font-bold text-[#0C3324] hover:border-[#008751]/50 hover:bg-[#E8F8F0] whitespace-nowrap cursor-pointer"
          >
            <ArrowsClockwise
              weight="bold"
              className={`h-4 w-4 ${isRefreshing ? 'animate-spin text-[#008751]' : ''}`}
            />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {voteRecord && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-[#008751]/35 bg-[#E8F8F0] px-4 py-3 text-sm font-bold text-[#005A35]">
          <span className="inline-flex items-center gap-2">
            <CheckCircle weight="fill" className="h-5 w-5 text-[#008751]" />
            <span>Your pulse is counted! Watch the live board update below.</span>
          </span>
          <span className="text-xs font-semibold text-[#0C3324]">
            1 vote per browser keeps it fair
          </span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2.5 rounded-2xl border-2 border-[#F25C3B] bg-[#FFEDE8] px-4 py-3 text-sm font-bold text-[#8C2410]"
        >
          <WarningCircle weight="fill" className="h-5 w-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Hero Live PVC Meter */}
      <div className="card-tactile rounded-2xl border border-[#008751]/15 bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <p className="text-xs font-bold tracking-wide text-[#3B5C4E] uppercase">
              Total People Who Voted
            </p>
            <div className="font-display mt-1 text-4xl font-extrabold text-[#0C3324] sm:text-5xl">
              {loading ? (
                <span className="inline-block h-11 w-28 animate-pulse rounded-xl bg-[#E8F8F0]" />
              ) : (
                <AnimatedNumber value={totalVotes} />
              )}
            </div>
          </div>

          <p className="rounded-full bg-[#FFF7D6] px-3.5 py-1.5 text-xs font-bold text-[#664700]">
            {totalVotes > 0 ? `${pct(pvcYes, totalVotes)}%` : '0%'} say they have
            their PVC
          </p>
        </div>

        {/* Plain-English breakdown summary */}
        <div className="mt-4 rounded-xl border border-[#008751]/20 bg-[#FCFAF4] px-4 py-3 text-sm leading-relaxed text-[#0C3324]">
          {loading ? (
            <span className="inline-block h-5 w-full max-w-xl animate-pulse rounded bg-[#E8F8F0]" />
          ) : totalVotes > 0 ? (
            <p>
              Out of{' '}
              <strong className="font-extrabold text-[#008751]">
                <AnimatedNumber value={totalVotes} />
              </strong>{' '}
              {totalVotes === 1 ? 'person who voted' : 'people who voted'}:{' '}
              <strong className="font-extrabold text-[#005A35]">
                <AnimatedNumber value={pvcYes} />
              </strong>{' '}
              said they have their PVC ({pct(pvcYes, totalVotes)}%),{' '}
              <strong className="font-extrabold text-[#805B00]">
                <AnimatedNumber value={pvcNo} />
              </strong>{' '}
              said they don&apos;t have their PVC ({pct(pvcNo, totalVotes)}%), and{' '}
              <strong className="font-extrabold text-[#A32C14]">
                <AnimatedNumber value={pvcDontCare} />
              </strong>{' '}
              said they don&apos;t care ({pct(pvcDontCare, totalVotes)}%).
            </p>
          ) : (
            <p>
              <strong>0 people</strong> have voted so far — be the first to
              share your PVC status and pick!
            </p>
          )}
        </div>

        {/* 3-segment proportional bar */}
        <div className="mt-5 flex h-5 w-full overflow-hidden rounded-full bg-[#F1F5F2]">
          {totalVotes > 0 ? (
            <>
              <div
                className="h-full bg-[#008751] transition-all duration-500"
                style={{ width: `${(pvcYes / totalVotes) * 100}%` }}
              />
              <div
                className="h-full bg-[#F5B700] transition-all duration-500"
                style={{ width: `${(pvcNo / totalVotes) * 100}%` }}
              />
              <div
                className="h-full bg-[#F25C3B] transition-all duration-500"
                style={{ width: `${(pvcDontCare / totalVotes) * 100}%` }}
              />
            </>
          ) : (
            <div className="h-full w-full bg-[repeating-linear-gradient(45deg,#E8F8F0,#E8F8F0_12px,#FFF7D6_12px,#FFF7D6_24px)]" />
          )}
        </div>

        {/* 3 PVC stat tiles */}
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-[#008751]/30 bg-[#E8F8F0] p-4">
            <p className="text-xs font-bold text-[#005A35]">Have PVC</p>
            <div className="mt-1 flex items-baseline gap-2">
              <AnimatedNumber
                value={pvcYes}
                className="font-display text-3xl font-extrabold text-[#0C3324]"
              />
              <span className="text-sm font-bold text-[#008751]">
                {pct(pvcYes, totalVotes)}%
              </span>
            </div>
            <p className="mt-1 text-xs font-semibold text-[#005A35]/85">
              out of {totalVotes.toLocaleString('en-NG')} total{' '}
              {totalVotes === 1 ? 'voter' : 'voters'}
            </p>
          </div>

          <div className="rounded-xl border border-[#D99B00]/40 bg-[#FFF7D6] p-4">
            <p className="text-xs font-bold text-[#664700]">No PVC Yet</p>
            <div className="mt-1 flex items-baseline gap-2">
              <AnimatedNumber
                value={pvcNo}
                className="font-display text-3xl font-extrabold text-[#0C3324]"
              />
              <span className="text-sm font-bold text-[#A67300]">
                {pct(pvcNo, totalVotes)}%
              </span>
            </div>
            <p className="mt-1 text-xs font-semibold text-[#664700]/85">
              out of {totalVotes.toLocaleString('en-NG')} total{' '}
              {totalVotes === 1 ? 'voter' : 'voters'}
            </p>
          </div>

          <div className="rounded-xl border border-[#F25C3B]/40 bg-[#FFEDE8] p-4">
            <p className="text-xs font-bold text-[#8C2410]">
              Don&apos;t Care
            </p>
            <div className="mt-1 flex items-baseline gap-2">
              <AnimatedNumber
                value={pvcDontCare}
                className="font-display text-3xl font-extrabold text-[#0C3324]"
              />
              <span className="text-sm font-bold text-[#D94322]">
                {pct(pvcDontCare, totalVotes)}%
              </span>
            </div>
            <p className="mt-1 text-xs font-semibold text-[#8C2410]/85">
              out of {totalVotes.toLocaleString('en-NG')} total{' '}
              {totalVotes === 1 ? 'voter' : 'voters'}
            </p>
          </div>
        </div>
      </div>

      {/* Shareable Badge Card for voters */}
      {voteRecord && <ShareBadgeCard voteRecord={voteRecord} />}

      {/* Main 2-column grid: Presidential Pulse Board + State Leaderboard */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Presidential Pulse Board */}
        <div className="card-tactile rounded-2xl border border-[#008751]/15 bg-white p-5 sm:p-6 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl font-extrabold text-[#0C3324]">
                Presidential Pulse Board
              </h2>
              <p className="text-xs font-semibold text-[#3B5C4E]">
                Compare PVC holders vs. everyone else ({filteredTotal.toLocaleString('en-NG')}{' '}
                {filteredTotal === 1 ? 'vote' : 'votes'} in view)
              </p>
            </div>

            <div
              className="flex flex-wrap rounded-full border border-[#0C3324]/15 bg-[#FCFAF4] p-1"
              role="tablist"
              aria-label="Filter results by PVC status"
            >
              {(
                [
                  { id: 'all', label: 'All Voters' },
                  { id: 'pvc_yes', label: 'PVC Holders' },
                  { id: 'non_pvc', label: "No PVC / Don't Care" },
                ] as const
              ).map((tab) => {
                const active = filter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setFilter(tab.id)}
                    className={`rounded-full px-3 py-1.5 text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-[#008751] text-white shadow-sm'
                        : 'text-[#3B5C4E] hover:text-[#0C3324]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {loading ? (
            <div className="mt-5 flex flex-col gap-3">
              {[0, 1, 2, 3].map((row) => (
                <div
                  key={row}
                  className="h-16 animate-pulse rounded-xl bg-[#F2F6F3]"
                />
              ))}
            </div>
          ) : filteredTotal === 0 ? (
            <div className="mt-6 rounded-2xl border-2 border-dashed border-[#008751]/25 bg-[#FCFAF4] px-6 py-10 text-center">
              <p className="font-display text-xl font-bold text-[#0C3324]">
                No votes in this slice yet
              </p>
              <p className="mt-1 text-sm text-[#3B5C4E]">
                Switch back to &ldquo;All Voters&rdquo; or be the first to stamp
                your pulse!
              </p>
            </div>
          ) : (
            <div className="mt-5 flex flex-col gap-3">
              {visibleCandidates.map(({ candidate, count }, idx) => {
                const share = filteredTotal > 0 ? (count / filteredTotal) * 100 : 0;
                const isMine = voteRecord?.candidateId === candidate.id;

                return (
                  <div
                    key={candidate.id}
                    className={`rounded-xl border p-3.5 transition-colors ${
                      isMine
                        ? 'border-[#008751] bg-[#E8F8F0]/55'
                        : 'border-[#0C3324]/10 bg-[#FCFAF4]/70'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${
                            idx === 0 && count > 0
                              ? 'bg-[#F5B700] text-[#0C3324]'
                              : 'bg-white text-[#3B5C4E] border border-[#0C3324]/15'
                          }`}
                        >
                          {idx + 1}
                        </span>
                        <CandidateAvatar
                          name={candidate.name}
                          photoUrl={candidate.photoUrl}
                          badgeColor={candidate.badgeColor}
                          isUndecided={candidate.isUndecided}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="truncate text-sm font-extrabold text-[#0C3324]">
                              {candidate.name}
                            </p>
                            <PartyLogoBadge
                              partyAcronym={candidate.partyAcronym}
                              partyName={candidate.partyName}
                              partyLogoUrl={candidate.partyLogoUrl}
                              badgeColor={candidate.badgeColor}
                              size="sm"
                            />
                            {isMine && (
                              <span className="rounded-full bg-[#008751] px-2 py-0.5 text-[10px] font-bold text-white">
                                You
                              </span>
                            )}
                          </div>
                          <p className="truncate text-[11px] font-medium text-[#3B5C4E]">
                            {candidate.isUndecided
                              ? candidate.partyName
                              : `VP: ${candidate.runningMate}`}
                          </p>
                        </div>
                      </div>

                      <div className="shrink-0 text-right">
                        <p className="font-display text-lg font-extrabold text-[#0C3324]">
                          {share.toFixed(1)}%
                        </p>
                        <p className="text-[11px] font-semibold text-[#3B5C4E]">
                          <AnimatedNumber value={count} />{' '}
                          {count === 1 ? 'vote' : 'votes'}
                        </p>
                      </div>
                    </div>

                    <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-white">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${share}%`,
                          backgroundColor: candidate.badgeColor,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {rankedCandidates.length > 6 && (
            <button
              type="button"
              onClick={() => setShowAllBallot((prev) => !prev)}
              className="mt-4 w-full rounded-xl border-2 border-[#0C3324]/12 bg-[#FCFAF4] py-2.5 text-sm font-bold text-[#0C3324] transition-colors hover:border-[#008751]/40 hover:bg-[#E8F8F0] cursor-pointer"
            >
              {showAllBallot
                ? 'Show compact leaderboard'
                : `Show all ${rankedCandidates.length} ballot options${hiddenZeroCount > 0 ? ` (+${hiddenZeroCount} more)` : ''}`}
            </button>
          )}

          <p className="mt-4 text-center text-xs font-medium text-[#547264]">
            Unofficial community pulse for fun &amp; civic engagement — not
            affiliated with INEC.
          </p>
        </div>

        {/* State & Diaspora Leaderboard */}
        <div className="card-tactile flex flex-col rounded-2xl border border-[#F5B700]/40 bg-[#FFFDF2] p-5 sm:p-6 lg:col-span-4">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFF7D6] text-[#A67300]">
              <Trophy weight="fill" className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-xl font-extrabold text-[#0C3324]">
                State Leaderboard
              </h2>
              <p className="text-xs font-semibold text-[#3B5C4E]">
                36 States + FCT + Diaspora
              </p>
            </div>
          </div>

          {!metrics || metrics.states.length === 0 ? (
            <div className="mt-5 flex flex-1 flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#D99B00]/35 bg-white p-6 text-center">
              <MapPin weight="fill" className="h-8 w-8 text-[#D99B00]" />
              <p className="mt-2 text-sm font-bold text-[#0C3324]">
                No state check-ins yet
              </p>
              <p className="mt-1 text-xs text-[#3B5C4E]">
                Pick your state or Diaspora when voting to put it on the board!
              </p>
            </div>
          ) : (
            <div className="mt-4 flex flex-col gap-2.5">
              {metrics.states.slice(0, 10).map((state, idx) => {
                const pvcReadyPct = pct(state.pvcYes, state.total);
                return (
                  <div
                    key={state.code}
                    className="flex items-center justify-between gap-2 rounded-xl border border-[#0C3324]/10 bg-white px-3.5 py-2.5"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${
                          idx === 0
                            ? 'bg-[#F5B700] text-[#0C3324]'
                            : 'bg-[#F2F6F3] text-[#3B5C4E]'
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-[#0C3324]">
                          {state.name}
                        </p>
                        <p className="text-[11px] font-semibold text-[#3B5C4E]">
                          <AnimatedNumber value={state.total} />{' '}
                          {state.total === 1 ? 'check-in' : 'check-ins'}
                        </p>
                      </div>
                    </div>

                    <span className="shrink-0 rounded-full bg-[#E8F8F0] px-2.5 py-1 text-[11px] font-bold text-[#005A35] whitespace-nowrap">
                      {pvcReadyPct}% PVC
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
