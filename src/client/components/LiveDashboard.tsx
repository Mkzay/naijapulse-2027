import { useMemo, useState } from 'react';
import {
  CheckCircle,
  MagnifyingGlass,
  MapPin,
  PencilSimple,
  ShareNetwork,
  Trophy,
  WarningCircle,
  X,
} from '@phosphor-icons/react';
import type { CandidateMetric, LiveMetricsResponse } from '../../shared/types';
import type { LocalVoteRecord } from '../hooks/useVoterState';
import { AnimatedNumber } from './AnimatedNumber';
import { CandidateAvatar, PartyLogoBadge } from './CandidateIdentity';
import { PvcArcSummary } from './PvcArcSummary';
import { ShareBadgeCard } from './ShareBadgeCard';

type FilterMode = 'all' | 'pvc_yes' | 'non_pvc';
type SortMode = 'votes' | 'pvc_yes' | 'pvc_rate';

interface LiveDashboardProps {
  metrics: LiveMetricsResponse | null;
  loading: boolean;
  error: string | null;
  voteRecord: LocalVoteRecord | null;
  canEditToday: boolean;
  editNotice?: string | null;
  onEditVote: () => void;
  onGoVote: () => void;
}

function getCandidateCount(
  candidate: CandidateMetric,
  filter: FilterMode,
): number {
  if (filter === 'pvc_yes') return candidate.pvcYes;
  if (filter === 'non_pvc') {
    return candidate.pvcNo + candidate.pvcNotRegistered + candidate.pvcDontCare;
  }
  return candidate.total;
}

export function LiveDashboard({
  metrics,
  loading,
  error,
  voteRecord,
  canEditToday,
  editNotice = null,
  onEditVote,
  onGoVote,
}: LiveDashboardProps) {
  const [filter, setFilter] = useState<FilterMode>('all');
  const [sortMode, setSortMode] = useState<SortMode>('votes');
  const [boardQuery, setBoardQuery] = useState('');
  const [showAllBallot, setShowAllBallot] = useState(false);

  const totalVotes = metrics?.totalVotes ?? 0;
  const pvcYes = metrics?.pvc.yes ?? 0;
  const pvcNo = metrics?.pvc.no ?? 0;
  const pvcNotRegistered = metrics?.pvc.notRegistered ?? 0;
  const pvcDontCare = metrics?.pvc.dontCare ?? 0;

  const pct = (value: number, denom: number) =>
    denom > 0 ? Math.round((value / denom) * 100) : 0;

  const filteredTotal = useMemo(() => {
    if (filter === 'pvc_yes') return pvcYes;
    if (filter === 'non_pvc') return pvcNo + pvcNotRegistered + pvcDontCare;
    return totalVotes;
  }, [filter, pvcYes, pvcNo, pvcNotRegistered, pvcDontCare, totalVotes]);

  const rankedCandidates = useMemo(() => {
    if (!metrics) return [];
    const sorted = [...metrics.candidates]
      .map((candidate) => ({
        candidate,
        count: getCandidateCount(candidate, filter),
      }))
      .sort((a, b) => {
        if (sortMode === 'pvc_yes') {
          return (
            b.candidate.pvcYes - a.candidate.pvcYes ||
            b.candidate.total - a.candidate.total ||
            a.candidate.partyAcronym.localeCompare(b.candidate.partyAcronym)
          );
        }
        if (sortMode === 'pvc_rate') {
          const rateA =
            a.candidate.total > 0 ? a.candidate.pvcYes / a.candidate.total : -1;
          const rateB =
            b.candidate.total > 0 ? b.candidate.pvcYes / b.candidate.total : -1;
          return (
            rateB - rateA ||
            b.candidate.pvcYes - a.candidate.pvcYes ||
            b.candidate.total - a.candidate.total ||
            a.candidate.partyAcronym.localeCompare(b.candidate.partyAcronym)
          );
        }
        return (
          b.count - a.count ||
          b.candidate.pvcYes - a.candidate.pvcYes ||
          a.candidate.partyAcronym.localeCompare(b.candidate.partyAcronym)
        );
      });

    const normalized = boardQuery.trim().toLowerCase();
    if (!normalized) return sorted;
    return sorted.filter(
      ({ candidate }) =>
        candidate.name.toLowerCase().includes(normalized) ||
        candidate.runningMate.toLowerCase().includes(normalized) ||
        candidate.partyAcronym.toLowerCase().includes(normalized) ||
        candidate.partyName.toLowerCase().includes(normalized),
    );
  }, [metrics, filter, sortMode, boardQuery]);

  const visibleCandidates = useMemo(() => {
    if (showAllBallot || boardQuery.trim()) return rankedCandidates;
    const withVotes = rankedCandidates.filter((item) => item.count > 0);
    if (withVotes.length >= 6) return withVotes;
    return rankedCandidates.slice(0, 6);
  }, [rankedCandidates, showAllBallot, boardQuery]);

  const hiddenZeroCount = rankedCandidates.length - visibleCandidates.length;

  const handleJumpToShare = () => {
    document
      .getElementById('share-badge')
      ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  return (
    <section className="mx-auto flex w-full max-w-6xl flex-col gap-5 px-4 py-5 sm:px-6 sm:py-7">
      {/* Compact Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#008751]/20 bg-[#ECFDF3] px-2.5 py-0.5 text-[11px] font-bold text-[#005A35]">
              <span className="relative flex h-2 w-2" aria-hidden="true">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#008751] opacity-65" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-[#008751]" />
              </span>
              <span>Live · auto-updating</span>
            </span>
            {voteRecord && (
              <>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#F4F7F5] px-2.5 py-0.5 text-[11px] font-bold text-[#0C3324]">
                  <CheckCircle weight="fill" className="h-3.5 w-3.5 text-[#008751]" />
                  <span>Your pulse is counted</span>
                </span>
                {canEditToday ? (
                  <button
                    type="button"
                    onClick={onEditVote}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold text-[#008751] underline decoration-[#008751]/35 underline-offset-4 transition-colors hover:text-[#005A35] whitespace-nowrap"
                  >
                    <PencilSimple weight="bold" className="h-3 w-3" />
                    <span>Change vote</span>
                  </button>
                ) : (
                  <span className="inline-flex items-center rounded-full bg-[#F4F7F5] px-2.5 py-0.5 text-[11px] font-semibold text-[#547264] whitespace-nowrap">
                    Edited today
                  </span>
                )}
              </>
            )}
          </div>
          <h1 className="font-display mt-2 text-2xl font-extrabold tracking-tight text-[#0C3324] sm:text-3xl">
            Nigeria 2027 Live Pulse
          </h1>
        </div>

        {voteRecord ? (
          <button
            type="button"
            onClick={handleJumpToShare}
            className="btn-stamp-primary inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#008751] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#007043] whitespace-nowrap cursor-pointer lg:hidden"
          >
            <ShareNetwork weight="bold" className="h-4 w-4" />
            <span>Share Badge</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onGoVote}
            className="btn-stamp-primary inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#008751] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#007043] sm:px-5 sm:py-2.5 sm:text-sm whitespace-nowrap cursor-pointer"
          >
            <span>Add Your Pulse</span>
          </button>
        )}
      </div>

      {editNotice && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-2xl border border-[#008751]/30 bg-[#ECFDF3] px-4 py-3 text-sm font-bold text-[#005A35]"
        >
          <CheckCircle weight="fill" className="h-5 w-5 shrink-0 text-[#008751]" />
          <span>{editNotice}</span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2.5 rounded-2xl border border-[#F25C3B]/45 bg-[#FFEDE8] px-4 py-3 text-sm font-bold text-[#8C2410]"
        >
          <WarningCircle weight="fill" className="h-5 w-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Unified 12-column responsive grid:
          Mobile DOM order: Total Voters -> Presidential Pulse Board -> State Leaderboard -> Share Badge Card.
          Desktop Row 1: Total Voters (7 cols) + Share Badge Card (5 cols) — balanced side-by-side!
          Desktop Row 2: Presidential Pulse Board (8 cols) + State Leaderboard (4 cols) — zero empty void! */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* DOM 1: Hybrid Semi-Circle PVC Arc Gauge + Borderless Hairline Ledger */}
        <PvcArcSummary
          totalVotes={totalVotes}
          pvcYes={pvcYes}
          pvcNo={pvcNo}
          pvcNotRegistered={pvcNotRegistered}
          pvcDontCare={pvcDontCare}
          loading={loading}
          className={
            voteRecord
              ? 'lg:col-span-7 lg:col-start-1 lg:row-start-1'
              : 'lg:col-span-12 lg:col-start-1 lg:row-start-1'
          }
        />

        {/* DOM 2: Presidential Pulse Board — right after Total Voters on mobile, Row 2 left on desktop */}
        <div className="card-surface rounded-2xl border border-[#0C3324]/10 bg-white p-4 sm:p-6 lg:col-span-8 lg:col-start-1 lg:row-start-2">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-display text-xl font-extrabold text-[#0C3324] sm:text-2xl">
                Presidential Pulse Board
              </h2>
              <p className="text-xs font-semibold text-[#426355]">
                {filteredTotal.toLocaleString('en-NG')}{' '}
                {filteredTotal === 1 ? 'vote' : 'votes'} in this filter
              </p>
            </div>

            <div
              className="flex flex-wrap rounded-full border border-[#0C3324]/12 bg-[#F4F7F5] p-1"
              role="tablist"
              aria-label="Filter results by PVC status"
            >
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'pvc_yes', label: 'PVC Holders' },
                  { id: 'non_pvc', label: 'Without PVC' },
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
                    className={`rounded-full px-3 py-1 text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-[#008751] text-white shadow-xs'
                        : 'text-[#426355] hover:text-[#0C3324]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Inline quick search + compact sort pills on the results board */}
          {!loading && filteredTotal > 0 && (
            <div className="mt-3.5 flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="flex flex-1 items-center gap-2 rounded-xl border border-[#0C3324]/10 bg-[#F8FAF8] px-3 py-2">
                <MagnifyingGlass
                  weight="bold"
                  className="h-4 w-4 shrink-0 text-[#426355]"
                  aria-hidden="true"
                />
                <label htmlFor="board-search" className="sr-only">
                  Find a candidate on the live board
                </label>
                <input
                  id="board-search"
                  type="search"
                  value={boardQuery}
                  onChange={(event) => setBoardQuery(event.target.value)}
                  placeholder="Find candidate or party..."
                  className="w-full min-w-0 bg-transparent text-xs font-medium text-[#0C3324] placeholder:text-[#5C7A6D] focus:outline-none sm:text-sm"
                />
                {boardQuery && (
                  <button
                    type="button"
                    onClick={() => setBoardQuery('')}
                    aria-label="Clear board search"
                    className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white text-[#426355] hover:text-[#0C3324] cursor-pointer"
                  >
                    <X weight="bold" className="h-3 w-3" />
                  </button>
                )}
              </div>

              <div
                className="flex shrink-0 items-center gap-1 rounded-xl border border-[#0C3324]/10 bg-[#F8FAF8] p-1"
                role="group"
                aria-label="Sort candidates"
              >
                <span className="pl-1.5 pr-0.5 text-[11px] font-bold text-[#547264] whitespace-nowrap">
                  Sort:
                </span>
                {(
                  [
                    { id: 'votes', label: 'Votes' },
                    { id: 'pvc_yes', label: 'Most PVC' },
                    { id: 'pvc_rate', label: 'PVC %' },
                  ] as const
                ).map((option) => {
                  const active = sortMode === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setSortMode(option.id)}
                      className={`flex-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition-all whitespace-nowrap cursor-pointer sm:flex-none ${
                        active
                          ? 'bg-white text-[#0C3324] shadow-xs'
                          : 'text-[#426355] hover:text-[#0C3324]'
                      }`}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {loading ? (
            <div className="mt-4 flex flex-col gap-3">
              {[0, 1, 2, 3].map((row) => (
                <div
                  key={row}
                  className="h-16 animate-pulse rounded-xl bg-[#F2F6F3]"
                />
              ))}
            </div>
          ) : filteredTotal === 0 ? (
            <div className="mt-4 rounded-2xl border border-dashed border-[#0C3324]/20 bg-[#F6F9F7] px-6 py-10 text-center">
              <p className="font-display text-xl font-bold text-[#0C3324]">
                No votes in this slice yet
              </p>
              <p className="mt-1 text-sm text-[#426355]">
                Switch back to &ldquo;All&rdquo; or be the first to stamp your
                pulse!
              </p>
            </div>
          ) : visibleCandidates.length === 0 ? (
            <div className="mt-4 rounded-2xl border border-dashed border-[#0C3324]/20 bg-[#F6F9F7] px-6 py-8 text-center">
              <p className="text-sm font-bold text-[#0C3324]">
                No match for &ldquo;{boardQuery}&rdquo;
              </p>
              <button
                type="button"
                onClick={() => setBoardQuery('')}
                className="mt-2 text-xs font-bold text-[#008751] underline underline-offset-4 cursor-pointer"
              >
                Reset search
              </button>
            </div>
          ) : (
            <div className="mt-4 flex flex-col gap-2.5">
              {visibleCandidates.map(({ candidate, count }, idx) => {
                const share = filteredTotal > 0 ? (count / filteredTotal) * 100 : 0;
                const isMine = voteRecord?.candidateId === candidate.id;

                return (
                  <div
                    key={candidate.id}
                    className={`rounded-xl border p-3 transition-colors sm:p-3.5 ${
                      isMine
                        ? 'border-[#008751]/60 bg-[#ECFDF3]/70'
                        : 'border-[#0C3324]/8 bg-[#F8FAF8]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${
                            idx === 0 && count > 0 && !boardQuery.trim()
                              ? 'bg-[#F59E0B] text-white'
                              : 'border border-[#0C3324]/15 bg-white text-[#426355]'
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
                          <p className="truncate text-[11px] font-medium text-[#426355]">
                            {candidate.isUndecided
                              ? candidate.partyName
                              : `VP: ${candidate.runningMate}`}
                          </p>
                        </div>
                      </div>

                      <div className="shrink-0 text-right">
                        <p className="font-display text-base font-extrabold text-[#0C3324] sm:text-lg">
                          {share.toFixed(1)}%
                        </p>
                        <p className="text-[11px] font-semibold text-[#426355]">
                          <AnimatedNumber value={count} />{' '}
                          {count === 1 ? 'vote' : 'votes'}
                        </p>
                      </div>
                    </div>

                    <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-white">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${share}%`,
                          backgroundColor: candidate.badgeColor,
                        }}
                      />
                    </div>

                    {candidate.total > 0 && (
                      <div className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-1.5 border-t border-[#0C3324]/8 pt-2 text-[11px] tabular-nums sm:flex sm:flex-wrap sm:items-center sm:justify-between sm:gap-x-4 sm:gap-y-1">
                        <span
                          className={`inline-flex items-center gap-1.5 transition-opacity ${
                            filter === 'non_pvc' ? 'opacity-60' : ''
                          }`}
                        >
                          <span
                            className="h-2 w-2 shrink-0 rounded-full bg-[#008751]"
                            aria-hidden="true"
                          />
                          <span className="font-medium text-[#426355]">
                            Have PVC
                          </span>
                          <span className="font-bold text-[#0C3324]">
                            <AnimatedNumber value={candidate.pvcYes} /> (
                            {pct(candidate.pvcYes, candidate.total)}%)
                          </span>
                        </span>

                        <span
                          className={`inline-flex items-center gap-1.5 transition-opacity ${
                            filter === 'pvc_yes' ? 'opacity-60' : ''
                          }`}
                        >
                          <span
                            className="h-2 w-2 shrink-0 rounded-full bg-[#F59E0B]"
                            aria-hidden="true"
                          />
                          <span className="font-medium text-[#426355]">
                            No PVC Yet
                          </span>
                          <span className="font-bold text-[#0C3324]">
                            <AnimatedNumber value={candidate.pvcNo} /> (
                            {pct(candidate.pvcNo, candidate.total)}%)
                          </span>
                        </span>

                        <span
                          className={`inline-flex items-center gap-1.5 transition-opacity ${
                            filter === 'pvc_yes' ? 'opacity-60' : ''
                          }`}
                        >
                          <span
                            className="h-2 w-2 shrink-0 rounded-full bg-[#6366F1]"
                            aria-hidden="true"
                          />
                          <span className="font-medium text-[#426355]">
                            Never Did
                          </span>
                          <span className="font-bold text-[#0C3324]">
                            <AnimatedNumber value={candidate.pvcNotRegistered} /> (
                            {pct(candidate.pvcNotRegistered, candidate.total)}%)
                          </span>
                        </span>

                        <span
                          className={`inline-flex items-center gap-1.5 transition-opacity ${
                            filter === 'pvc_yes' ? 'opacity-60' : ''
                          }`}
                        >
                          <span
                            className="h-2 w-2 shrink-0 rounded-full bg-[#0EA5E9]"
                            aria-hidden="true"
                          />
                          <span className="font-medium text-[#426355]">
                            Don&apos;t Care
                          </span>
                          <span className="font-bold text-[#0C3324]">
                            <AnimatedNumber value={candidate.pvcDontCare} /> (
                            {pct(candidate.pvcDontCare, candidate.total)}%)
                          </span>
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {!boardQuery.trim() && rankedCandidates.length > 6 && (
            <button
              type="button"
              onClick={() => setShowAllBallot((prev) => !prev)}
              className="mt-4 w-full rounded-xl border border-[#0C3324]/12 bg-[#F6F9F7] py-2.5 text-sm font-bold text-[#0C3324] transition-colors hover:border-[#008751]/40 hover:bg-[#ECFDF3] cursor-pointer"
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

        {/* DOM 3: State Leaderboard — Row 2 right on desktop, directly below poll on mobile */}
        <div className="card-surface flex flex-col rounded-2xl border border-[#0C3324]/10 bg-white p-5 lg:col-span-4 lg:col-start-9 lg:row-start-2 lg:self-start">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFFBEB] text-[#D97706]">
              <Trophy weight="fill" className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-extrabold text-[#0C3324]">
                State Leaderboard
              </h2>
              <p className="text-xs font-semibold text-[#426355]">
                36 States + FCT + Diaspora
              </p>
            </div>
          </div>

          {!metrics || metrics.states.length === 0 ? (
            <div className="mt-4 flex flex-col items-center justify-center rounded-xl border border-dashed border-[#0C3324]/20 bg-[#F6F9F7] p-6 text-center">
              <MapPin weight="fill" className="h-7 w-7 text-[#008751]" />
              <p className="mt-1.5 text-sm font-bold text-[#0C3324]">
                No state check-ins yet
              </p>
              <p className="mt-0.5 text-xs text-[#426355]">
                Pick your state when voting to put it on the board!
              </p>
            </div>
          ) : (
            <div className="mt-4 flex flex-col gap-2">
              {metrics.states.slice(0, 10).map((state, idx) => {
                const pvcReadyPct = pct(state.pvcYes, state.total);
                return (
                  <div
                    key={state.code}
                    className="flex items-center justify-between gap-2 rounded-xl border border-[#0C3324]/8 bg-[#F6F9F7] px-3 py-2"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${
                          idx === 0
                            ? 'bg-[#F59E0B] text-white'
                            : 'border border-[#0C3324]/15 bg-white text-[#426355]'
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-[#0C3324]">
                          {state.name}
                        </p>
                        <p className="text-[11px] font-semibold text-[#426355]">
                          <AnimatedNumber value={state.total} />{' '}
                          {state.total === 1 ? 'vote' : 'votes'}
                        </p>
                      </div>
                    </div>

                    <span className="shrink-0 rounded-full bg-[#ECFDF3] px-2.5 py-0.5 text-[11px] font-bold text-[#005A35] whitespace-nowrap">
                      {pvcReadyPct}% PVC
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* DOM 4: Share Badge Card — proudly in Row 1 right on desktop, cleanly 4th on mobile */}
        {voteRecord && (
          <div className="lg:col-span-5 lg:col-start-8 lg:row-start-1">
            <ShareBadgeCard
              voteRecord={voteRecord}
              canEditToday={canEditToday}
              onEditVote={onEditVote}
            />
          </div>
        )}
      </div>
    </section>
  );
}
