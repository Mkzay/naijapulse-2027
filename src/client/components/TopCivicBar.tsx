import { ChartBar, Clock, CheckCircle, UsersThree } from '@phosphor-icons/react';
import { useElectionCountdown } from '../hooks/useElectionCountdown';
import { AnimatedNumber } from './AnimatedNumber';

interface TopCivicBarProps {
  totalVotes: number | null;
  view: 'vote' | 'results';
  hasVoted: boolean;
  onToggleView: () => void;
  onBrandClick: () => void;
}

export function TopCivicBar({
  totalVotes,
  view,
  hasVoted,
  onToggleView,
  onBrandClick,
}: TopCivicBarProps) {
  const countdown = useElectionCountdown();

  return (
    <header className="sticky top-0 z-40 border-b border-[#008751]/15 bg-white/95 backdrop-blur-sm">
      <div className="ankara-ribbon" aria-hidden="true" />
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <button
          type="button"
          onClick={onBrandClick}
          className="flex shrink-0 items-center gap-2.5 rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#008751]"
        >
          <span
            className="flex h-8 w-8 shrink-0 overflow-hidden rounded-full border border-[#008751]/25 shadow-sm"
            aria-hidden="true"
          >
            <span className="h-full w-1/3 bg-[#008751]" />
            <span className="h-full w-1/3 bg-white" />
            <span className="h-full w-1/3 bg-[#008751]" />
          </span>
          <span className="font-display text-lg font-extrabold tracking-tight text-[#0C3324] sm:text-xl whitespace-nowrap">
            NaijaPulse{' '}
            <span className="text-[#008751]">2027</span>
          </span>
        </button>

        <div
          className="hidden items-center gap-2 rounded-full border border-[#0C3324]/10 bg-[#F4F7F5] px-3.5 py-1.5 text-xs font-semibold text-[#426355] md:flex"
          aria-live="polite"
        >
          <Clock weight="bold" className="h-4 w-4 text-[#008751]" />
          {countdown.isLive ? (
            <span>Election Day is here!</span>
          ) : (
            <span className="whitespace-nowrap">
              Jan 16, 2027:{' '}
              <span
                className="font-bold text-[#0C3324]"
                style={{ fontVariantNumeric: 'tabular-nums' }}
              >
                {countdown.days}d {String(countdown.hours).padStart(2, '0')}h{' '}
                {String(countdown.minutes).padStart(2, '0')}m{' '}
                {String(countdown.seconds).padStart(2, '0')}s
              </span>
            </span>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <div className="hidden items-center gap-1.5 rounded-full border border-[#008751]/15 bg-[#ECFDF3] px-3 py-1.5 text-xs font-bold text-[#005A35] sm:flex whitespace-nowrap">
            <span className="relative flex h-2 w-2" aria-hidden="true">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#008751] opacity-65" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[#008751]" />
            </span>
            <UsersThree weight="bold" className="h-3.5 w-3.5 text-[#008751]" />
            {totalVotes === null ? (
              <span>Live</span>
            ) : (
              <>
                <AnimatedNumber value={totalVotes} />
                <span>voted</span>
              </>
            )}
          </div>

          {!hasVoted && (
            <button
              type="button"
              onClick={onToggleView}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#008751]/35 bg-white px-3.5 py-1.5 text-xs font-bold text-[#005A35] transition-colors hover:bg-[#ECFDF3] active:translate-y-[1px] sm:text-sm whitespace-nowrap cursor-pointer"
            >
              <ChartBar weight="bold" className="h-4 w-4 text-[#008751]" />
              <span>{view === 'vote' ? 'Live Results' : 'Cast Your Pulse'}</span>
            </button>
          )}

          {hasVoted && (
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#008751] px-3.5 py-1.5 text-xs font-bold text-white sm:text-sm whitespace-nowrap">
              <CheckCircle weight="fill" className="h-4 w-4" />
              <span>Stamped</span>
            </span>
          )}
        </div>
      </div>

      {/* Compact mobile countdown bar */}
      <div className="flex items-center justify-center gap-2 border-t border-[#0C3324]/8 bg-[#F4F7F5] px-3 py-1 text-[11px] font-semibold text-[#426355] md:hidden">
        <Clock weight="bold" className="h-3.5 w-3.5 text-[#008751]" />
        {countdown.isLive ? (
          <span>Jan 16, 2027 Election Day!</span>
        ) : (
          <span style={{ fontVariantNumeric: 'tabular-nums' }}>
            Jan 16, 2027 in <strong className="text-[#0C3324]">{countdown.days}d</strong>{' '}
            {String(countdown.hours).padStart(2, '0')}h{' '}
            {String(countdown.minutes).padStart(2, '0')}m{' '}
            {String(countdown.seconds).padStart(2, '0')}s
          </span>
        )}
      </div>
    </header>
  );
}
