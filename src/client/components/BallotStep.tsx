import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle,
  MagnifyingGlass,
  MapPin,
  Stamp,
  WarningCircle,
} from '@phosphor-icons/react';
import { CANDIDATES } from '../../shared/candidates';
import {
  NIGERIAN_LOCATIONS,
  POPULAR_LOCATION_CODES,
  STATE_MAP,
} from '../../shared/states';
import type { PvcStatus } from '../../shared/types';
import { CandidateAvatar, PartyLogoBadge } from './CandidateIdentity';

interface BallotStepProps {
  pvcStatus: PvcStatus;
  submitting: boolean;
  submitError: string | null;
  onChangePvc: () => void;
  onSubmit: (payload: {
    pvcStatus: PvcStatus;
    candidateId: string;
    stateCode: string | null;
  }) => void;
}

const PVC_BADGE_MAP: Record<
  PvcStatus,
  { label: string; bgClass: string; textClass: string; borderClass: string }
> = {
  yes: {
    label: 'PVC Ready!',
    bgClass: 'bg-[#E8F8F0]',
    textClass: 'text-[#005A35]',
    borderClass: 'border-[#008751]/40',
  },
  no: {
    label: 'No PVC Yet',
    bgClass: 'bg-[#FFF7D6]',
    textClass: 'text-[#664700]',
    borderClass: 'border-[#D99B00]/50',
  },
  dont_care: {
    label: 'I No Send (Vibes)',
    bgClass: 'bg-[#FFEDE8]',
    textClass: 'text-[#8C2410]',
    borderClass: 'border-[#F25C3B]/45',
  },
};

export function BallotStep({
  pvcStatus,
  submitting,
  submitError,
  onChangePvc,
  onSubmit,
}: BallotStepProps) {
  const [query, setQuery] = useState('');
  const [selectedCandidateId, setSelectedCandidateId] = useState<string | null>(
    null,
  );
  const [stateCode, setStateCode] = useState<string>('');

  const filteredCandidates = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return CANDIDATES;
    return CANDIDATES.filter(
      (candidate) =>
        candidate.name.toLowerCase().includes(normalized) ||
        candidate.runningMate.toLowerCase().includes(normalized) ||
        candidate.partyAcronym.toLowerCase().includes(normalized) ||
        candidate.partyName.toLowerCase().includes(normalized),
    );
  }, [query]);

  const badge = PVC_BADGE_MAP[pvcStatus];
  const selectedCandidate = useMemo(
    () => CANDIDATES.find((c) => c.id === selectedCandidateId) ?? null,
    [selectedCandidateId],
  );

  const handleConfirm = () => {
    if (!selectedCandidateId || submitting) return;
    onSubmit({
      pvcStatus,
      candidateId: selectedCandidateId,
      stateCode: stateCode || null,
    });
  };

  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-6 pb-32 sm:px-6 sm:py-8 sm:pb-28">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onChangePvc}
          className="inline-flex items-center gap-1.5 rounded-full border border-[#0C3324]/15 bg-white px-3.5 py-1.5 text-sm font-semibold text-[#0C3324] transition-colors hover:bg-[#E8F8F0] cursor-pointer whitespace-nowrap"
        >
          <ArrowLeft weight="bold" className="h-4 w-4" />
          <span>Change PVC answer</span>
        </button>

        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold ${badge.bgClass} ${badge.textClass} ${badge.borderClass}`}
        >
          <CheckCircle weight="fill" className="h-4 w-4" />
          <span>Your check-in: {badge.label}</span>
        </span>
      </div>

      <div className="mt-5 max-w-2xl">
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-[#0C3324] sm:text-4xl">
          Who are you voting for?
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[#3B5C4E] sm:text-base">
          All 18 official INEC 2027 presidential tickets listed alphabetically
          by party, plus an Undecided / None option. Pick one to stamp your pulse!
        </p>
      </div>

      {/* Search bar with explicit label */}
      <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div className="w-full max-w-md">
          <label
            htmlFor="candidate-search"
            className="block text-xs font-bold text-[#0C3324]"
          >
            Search candidate, running mate, or party
          </label>
          <div className="relative mt-1.5">
            <MagnifyingGlass
              weight="bold"
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#3B5C4E]"
            />
            <input
              id="candidate-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Try Obi, Tinubu, Atiku, Makinde, Sowore..."
              className="w-full rounded-xl border-2 border-[#0C3324]/15 bg-white py-2.5 pl-10 pr-4 text-sm font-medium text-[#0C3324] placeholder:text-[#5C7A6D] focus:border-[#008751] focus:outline-none focus:ring-4 focus:ring-[#008751]/15"
            />
          </div>
        </div>

        <p className="text-xs font-semibold text-[#3B5C4E]">
          Showing <strong className="text-[#0C3324]">{filteredCandidates.length}</strong>{' '}
          of {CANDIDATES.length} ballot options
        </p>
      </div>

      {/* Equal-weight ballot grid */}
      {filteredCandidates.length === 0 ? (
        <div className="mt-6 rounded-2xl border-2 border-dashed border-[#008751]/30 bg-white p-10 text-center">
          <p className="font-display text-xl font-bold text-[#0C3324]">
            No candidate matched &ldquo;{query}&rdquo;
          </p>
          <p className="mt-1 text-sm text-[#3B5C4E]">
            Check the spelling or clear search to see all 18 INEC candidates.
          </p>
          <button
            type="button"
            onClick={() => setQuery('')}
            className="mt-4 rounded-full bg-[#008751] px-4 py-2 text-sm font-bold text-white hover:bg-[#007043] cursor-pointer"
          >
            Show all candidates
          </button>
        </div>
      ) : (
        <div className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredCandidates.map((candidate) => {
            const isSelected = selectedCandidateId === candidate.id;
            return (
              <button
                key={candidate.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setSelectedCandidateId(candidate.id)}
                className={`group flex flex-col justify-between rounded-2xl border-2 p-4 text-left transition-all duration-150 active:translate-y-[1px] cursor-pointer ${
                  isSelected
                    ? 'border-[#008751] bg-[#E8F8F0] shadow-[0_4px_0_#008751]'
                    : 'border-[#0C3324]/12 bg-white hover:border-[#008751]/55 hover:shadow-[0_3px_0_rgba(0,135,81,0.16)]'
                }`}
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex min-w-0 items-center gap-3">
                    <CandidateAvatar
                      name={candidate.name}
                      photoUrl={candidate.photoUrl}
                      badgeColor={candidate.badgeColor}
                      isUndecided={candidate.isUndecided}
                      size="md"
                    />
                    <PartyLogoBadge
                      partyAcronym={candidate.partyAcronym}
                      partyName={candidate.partyName}
                      partyLogoUrl={candidate.partyLogoUrl}
                      badgeColor={candidate.badgeColor}
                      size="md"
                    />
                  </div>

                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
                      isSelected
                        ? 'border-[#008751] bg-[#008751] text-white'
                        : 'border-[#0C3324]/20 bg-[#FCFAF4]'
                    }`}
                    aria-hidden="true"
                  >
                    {isSelected && <CheckCircle weight="fill" className="h-4 w-4" />}
                  </span>
                </div>

                <div className="mt-3">
                  <h2 className="font-display text-lg font-extrabold leading-snug text-[#0C3324]">
                    {candidate.name}
                  </h2>
                  <p className="mt-0.5 text-xs font-semibold text-[#3B5C4E]">
                    {candidate.isUndecided
                      ? candidate.runningMate
                      : `VP: ${candidate.runningMate}`}
                  </p>
                  <p className="mt-1.5 text-[11px] font-medium text-[#547264]">
                    {candidate.partyName}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Optional State / Diaspora picker */}
      <div className="card-tactile mt-7 rounded-2xl border border-[#F5B700]/40 bg-[#FFFDF2] p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-md flex-1">
            <label
              htmlFor="state-selector"
              className="flex items-center gap-1.5 text-sm font-bold text-[#0C3324]"
            >
              <MapPin weight="fill" className="h-4 w-4 text-[#008751]" />
              <span>Where you dey rep? (Optional)</span>
            </label>
            <p className="mt-0.5 text-xs text-[#3B5C4E]">
              Adds your state to the fun State &amp; Diaspora leaderboard. Skip if
              you prefer.
            </p>
            <select
              id="state-selector"
              value={stateCode}
              onChange={(event) => setStateCode(event.target.value)}
              className="mt-2.5 w-full rounded-xl border-2 border-[#0C3324]/15 bg-white px-3.5 py-2.5 text-sm font-semibold text-[#0C3324] focus:border-[#008751] focus:outline-none focus:ring-4 focus:ring-[#008751]/15"
            >
              <option value="">Skip — keep my location private</option>
              {NIGERIAN_LOCATIONS.map((loc) => (
                <option key={loc.code} value={loc.code}>
                  {loc.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap gap-2">
            {POPULAR_LOCATION_CODES.map((code) => {
              const loc = STATE_MAP.get(code);
              if (!loc) return null;
              const active = stateCode === code;
              return (
                <button
                  key={code}
                  type="button"
                  onClick={() => setStateCode(active ? '' : code)}
                  className={`rounded-full border px-3 py-1.5 text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                    active
                      ? 'border-[#008751] bg-[#008751] text-white'
                      : 'border-[#0C3324]/15 bg-white text-[#0C3324] hover:border-[#008751]/60 hover:bg-[#E8F8F0]'
                  }`}
                >
                  {loc.name}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Inline submission error */}
      {submitError && (
        <div
          role="alert"
          className="mt-4 flex items-center gap-2.5 rounded-xl border-2 border-[#F25C3B] bg-[#FFEDE8] px-4 py-3 text-sm font-bold text-[#8C2410]"
        >
          <WarningCircle weight="fill" className="h-5 w-5 shrink-0 text-[#D94322]" />
          <span>{submitError}</span>
        </div>
      )}

      {/* Sticky action bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[#008751]/20 bg-white/95 px-4 py-3.5 shadow-[0_-6px_24px_rgba(12,51,36,0.08)] backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
          <div className="min-w-0">
            {selectedCandidate ? (
              <div className="flex min-w-0 items-center gap-2.5">
                <PartyLogoBadge
                  partyAcronym={selectedCandidate.partyAcronym}
                  partyName={selectedCandidate.partyName}
                  partyLogoUrl={selectedCandidate.partyLogoUrl}
                  badgeColor={selectedCandidate.badgeColor}
                  size="sm"
                />
                <p className="truncate text-sm font-bold text-[#0C3324]">
                  Ready:{' '}
                  <span className="text-[#008751]">
                    {selectedCandidate.name}
                  </span>
                </p>
              </div>
            ) : (
              <p className="text-sm font-semibold text-[#3B5C4E]">
                Tap a candidate card above to stamp your vote
              </p>
            )}
          </div>

          <button
            type="button"
            disabled={!selectedCandidateId || submitting}
            onClick={handleConfirm}
            className={`inline-flex shrink-0 items-center gap-2 rounded-full px-6 py-3 text-sm font-extrabold text-white transition-all whitespace-nowrap cursor-pointer ${
              selectedCandidateId && !submitting
                ? 'btn-stamp-primary bg-[#008751] hover:bg-[#007043]'
                : 'cursor-not-allowed bg-[#9BB4A9]'
            }`}
          >
            <Stamp weight="fill" className="h-4 w-4" />
            <span>{submitting ? 'Stamping...' : 'Stamp My Vote!'}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
