import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle,
  LockSimple,
  MagnifyingGlass,
  MapPin,
  Stamp,
  WarningCircle,
  X,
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
  isEditing?: boolean;
  initialCandidateId?: string | null;
  lockedStateCode?: string | null;
  onCancelEdit?: () => void;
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
    bgClass: 'bg-[#ECFDF3]',
    textClass: 'text-[#005A35]',
    borderClass: 'border-[#008751]/25',
  },
  no: {
    label: 'No PVC Yet',
    bgClass: 'bg-[#FFFBEB]',
    textClass: 'text-[#92400E]',
    borderClass: 'border-[#F59E0B]/35',
  },
  not_registered: {
    label: "Didn't Do PVC",
    bgClass: 'bg-[#EEF2FF]',
    textClass: 'text-[#3730A3]',
    borderClass: 'border-[#6366F1]/30',
  },
  dont_care: {
    label: 'I No Send (Vibes)',
    bgClass: 'bg-[#F0F9FF]',
    textClass: 'text-[#0369A1]',
    borderClass: 'border-[#0EA5E9]/30',
  },
};

export function BallotStep({
  pvcStatus,
  submitting,
  submitError,
  isEditing = false,
  initialCandidateId = null,
  lockedStateCode = null,
  onCancelEdit,
  onChangePvc,
  onSubmit,
}: BallotStepProps) {
  const [query, setQuery] = useState('');
  const [selectedCandidateId, setSelectedCandidateId] = useState<string | null>(
    initialCandidateId ?? null,
  );
  const [stateCode, setStateCode] = useState<string>(lockedStateCode ?? '');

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
  const selectedLocation = isEditing
    ? lockedStateCode
      ? STATE_MAP.get(lockedStateCode) ?? null
      : null
    : stateCode
      ? STATE_MAP.get(stateCode) ?? null
      : null;

  const handleConfirm = () => {
    if (!selectedCandidateId || submitting) return;
    onSubmit({
      pvcStatus,
      candidateId: selectedCandidateId,
      stateCode: isEditing ? lockedStateCode : stateCode || null,
    });
  };

  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-5 pb-32 sm:px-6 sm:py-7 sm:pb-28">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onChangePvc}
          className="inline-flex items-center gap-1.5 rounded-full border border-[#0C3324]/15 bg-white px-3.5 py-1.5 text-sm font-semibold text-[#0C3324] transition-colors hover:bg-[#ECFDF3] cursor-pointer whitespace-nowrap"
        >
          <ArrowLeft weight="bold" className="h-4 w-4" />
          <span>Change PVC answer</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold ${badge.bgClass} ${badge.textClass} ${badge.borderClass}`}
          >
            <CheckCircle weight="fill" className="h-4 w-4" />
            <span>{badge.label}</span>
          </span>
          {isEditing && onCancelEdit && (
            <button
              type="button"
              onClick={onCancelEdit}
              className="inline-flex cursor-pointer items-center rounded-full border border-[#0C3324]/15 bg-white px-3.5 py-1.5 text-xs font-bold text-[#0C3324] transition-colors hover:bg-[#F4F7F5] whitespace-nowrap"
            >
              Cancel
            </button>
          )}
        </div>
      </div>

      <div className="mt-4 max-w-2xl">
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-[#0C3324] sm:text-4xl">
          {isEditing ? 'Update your presidential pick' : 'Who are you voting for?'}
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-[#426355] sm:text-base">
          {isEditing
            ? 'Choose from all 18 official INEC 2027 tickets or Undecided.'
            : "First tell us where you're voting from (optional), then pick from all 18 official INEC 2027 tickets or Undecided."}
        </p>
      </div>

      {/* Location / State Picker — hidden in edit mode (state stays locked) */}
      {isEditing ? (
        selectedLocation && (
          <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-[#0C3324]/12 bg-white px-3.5 py-2 text-xs font-bold text-[#0C3324]">
            <MapPin weight="fill" className="h-4 w-4 text-[#008751]" />
            <span>State locked: {selectedLocation.name}</span>
            <LockSimple weight="bold" className="h-3.5 w-3.5 text-[#547264]" />
          </div>
        )
      ) : (
        <div className="card-surface mt-5 rounded-2xl border border-[#0C3324]/10 bg-white p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor="state-selector"
            className="flex items-center gap-1.5 text-sm font-bold text-[#0C3324]"
          >
            <MapPin weight="fill" className="h-4 w-4 text-[#008751]" />
            <span>Where are you voting from?</span>
            <span className="rounded-full bg-[#F4F7F5] px-2 py-0.5 text-[11px] font-semibold text-[#426355]">
              Optional
            </span>
          </label>

          {selectedLocation && (
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#ECFDF3] px-3 py-1 text-xs font-bold text-[#005A35]">
              <span>Repping {selectedLocation.name}</span>
              <button
                type="button"
                onClick={() => setStateCode('')}
                className="inline-flex items-center rounded-full p-0.5 hover:bg-[#008751]/15 cursor-pointer"
                aria-label="Clear selected location"
              >
                <X weight="bold" className="h-3 w-3" />
              </button>
            </div>
          )}
        </div>

        <div className="mt-3 flex flex-col gap-3 md:flex-row md:items-center">
          <select
            id="state-selector"
            value={stateCode}
            onChange={(event) => setStateCode(event.target.value)}
            className="w-full shrink-0 rounded-xl border border-[#0C3324]/15 bg-[#F8FAF8] px-3.5 py-2.5 text-sm font-semibold text-[#0C3324] focus:border-[#008751] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#008751]/12 md:w-64"
          >
            <option value="">All 36 states &amp; Diaspora...</option>
            {NIGERIAN_LOCATIONS.map((loc) => (
              <option key={loc.code} value={loc.code}>
                {loc.name}
              </option>
            ))}
          </select>

          <div className="flex flex-wrap gap-1.5">
            {POPULAR_LOCATION_CODES.map((code) => {
              const loc = STATE_MAP.get(code);
              if (!loc) return null;
              const active = stateCode === code;
              return (
                <button
                  key={code}
                  type="button"
                  onClick={() => setStateCode(active ? '' : code)}
                  className={`rounded-full border px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'border-[#008751] bg-[#008751] text-white'
                      : 'border-[#0C3324]/12 bg-white text-[#0C3324] hover:border-[#008751]/50 hover:bg-[#ECFDF3]'
                  }`}
                >
                  {loc.name}
                </button>
              );
            })}
          </div>
        </div>
        </div>
      )}

      {/* Sticky Candidate Search Bar */}
      <div className="sticky top-[98px] z-20 -mx-4 mt-4 bg-[#F8FAF8]/95 px-4 py-3 backdrop-blur-sm md:top-[70px] sm:mx-0 sm:px-0">
        <div className="card-surface flex items-center gap-2.5 rounded-2xl border border-[#0C3324]/10 bg-white px-3 py-2">
          <MagnifyingGlass
            weight="bold"
            className="ml-1 h-4 w-4 shrink-0 text-[#008751]"
            aria-hidden="true"
          />
          <label htmlFor="candidate-search" className="sr-only">
            Search candidate, running mate, or party
          </label>
          <input
            id="candidate-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search candidate, VP, or party (Obi, Tinubu, Atiku, APC...)"
            className="w-full min-w-0 bg-transparent py-1 text-sm font-medium text-[#0C3324] placeholder:text-[#5C7A6D] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#F4F7F5] text-[#426355] hover:bg-[#ECFDF3] hover:text-[#0C3324] cursor-pointer"
            >
              <X weight="bold" className="h-3.5 w-3.5" />
            </button>
          )}
          <span className="shrink-0 rounded-full bg-[#F4F7F5] px-2.5 py-1 text-xs font-bold text-[#426355] whitespace-nowrap">
            {filteredCandidates.length}/{CANDIDATES.length}
          </span>
        </div>
      </div>

      {/* Inline submission error */}
      {submitError && (
        <div
          role="alert"
          className="mt-3 flex items-center gap-2.5 rounded-xl border border-[#F25C3B]/45 bg-[#FFEDE8] px-4 py-3 text-sm font-bold text-[#8C2410]"
        >
          <WarningCircle weight="fill" className="h-5 w-5 shrink-0 text-[#D94322]" />
          <span>{submitError}</span>
        </div>
      )}

      {/* Equal-weight ballot grid */}
      {filteredCandidates.length === 0 ? (
        <div className="mt-4 rounded-2xl border border-dashed border-[#008751]/35 bg-white p-10 text-center">
          <p className="font-display text-xl font-bold text-[#0C3324]">
            No candidate matched &ldquo;{query}&rdquo;
          </p>
          <p className="mt-1 text-sm text-[#426355]">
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
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filteredCandidates.map((candidate) => {
            const isSelected = selectedCandidateId === candidate.id;
            const isCurrent = isEditing && initialCandidateId === candidate.id;
            return (
              <button
                key={candidate.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setSelectedCandidateId(candidate.id)}
                className={`group card-interactive flex flex-col justify-between rounded-2xl border p-4 text-left active:translate-y-[1px] cursor-pointer ${
                  isSelected
                    ? 'border-[#008751] bg-[#ECFDF3]/85 ring-2 ring-[#008751]/20'
                    : 'card-surface border-[#0C3324]/10 bg-white hover:-translate-y-0.5 hover:border-[#008751]/50'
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

                  <div className="flex shrink-0 items-center gap-1.5">
                    {isCurrent && (
                      <span className="rounded-full bg-[#0C3324]/10 px-2 py-0.5 text-[10px] font-bold text-[#0C3324] whitespace-nowrap">
                        Current
                      </span>
                    )}
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
                        isSelected
                          ? 'border-[#008751] bg-[#008751] text-white'
                          : 'border-[#0C3324]/20 bg-[#F8FAF8]'
                      }`}
                      aria-hidden="true"
                    >
                      {isSelected && <CheckCircle weight="fill" className="h-4 w-4" />}
                    </span>
                  </div>
                </div>

                <div className="mt-3">
                  <h2 className="font-display text-lg font-extrabold leading-snug text-[#0C3324]">
                    {candidate.name}
                  </h2>
                  <p className="mt-0.5 text-xs font-semibold text-[#426355]">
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

      {/* Sticky action bar */}
      <div className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-[#0C3324]/10 bg-white/95 px-4 pt-3 shadow-[0_-6px_24px_rgba(12,51,36,0.06)] backdrop-blur-sm">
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
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-[#0C3324]">
                    {selectedCandidate.name}
                  </p>
                  {selectedLocation && (
                    <p className="truncate text-[11px] font-semibold text-[#008751]">
                      From {selectedLocation.name}
                    </p>
                  )}
                </div>
              </div>
            ) : (
              <p className="text-sm font-semibold text-[#426355]">
                Tap a candidate to stamp your vote
              </p>
            )}
          </div>

          <button
            type="button"
            disabled={!selectedCandidateId || submitting}
            onClick={handleConfirm}
            className={`inline-flex shrink-0 items-center gap-2 rounded-full px-5 py-3 text-sm font-extrabold text-white transition-all whitespace-nowrap cursor-pointer sm:px-6 ${
              selectedCandidateId && !submitting
                ? 'btn-stamp-primary bg-[#008751] hover:bg-[#007043]'
                : 'cursor-not-allowed bg-[#9BB4A9]'
            }`}
          >
            <Stamp weight="fill" className="h-4 w-4" />
            <span>
              {submitting
                ? isEditing
                  ? 'Updating...'
                  : 'Stamping...'
                : isEditing
                  ? 'Update My Vote'
                  : 'Stamp My Vote!'}
            </span>
          </button>
        </div>
      </div>
    </section>
  );
}
