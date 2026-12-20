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
          className="hidden items-center gap-2 rounded-full border border-[#F5B700]/50 bg-[#FFF7D6] px-3.5 py-1.5 text-xs font-semibold text-[#664700] md:flex"
          aria-live="polite"
        >
          <Clock weight="bold" className="h-4 w-4 text-[#A67300]" />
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
          <div className="hidden items-center gap-1.5 rounded-full bg-[#E8F8F0] px-3 py-1.5 text-xs font-bold text-[#005A35] sm:flex whitespace-nowrap">
            <UsersThree weight="bold" className="h-4 w-4 text-[#008751]" />
            {totalVotes === null ? (
              <span>Live</span>
            ) : (
              <>
                <AnimatedNumber value={totalVotes} />
                <span>check-ins</span>
              </>
            )}
          </div>

          {!hasVoted && (
            <button
              type="button"
              onClick={onToggleView}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full border-2 border-[#008751] bg-white px-3.5 py-1.5 text-xs font-bold text-[#005A35] transition-all hover:bg-[#E8F8F0] active:translate-y-[1px] sm:text-sm whitespace-nowrap cursor-pointer"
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
      <div className="flex items-center justify-center gap-2 border-t border-[#F5B700]/30 bg-[#FFF7D6]/85 px-3 py-1 text-[11px] font-semibold text-[#664700] md:hidden">
        <Clock weight="bold" className="h-3.5 w-3.5 text-[#A67300]" />
        {countdown.isLive ? (
          <span>Jan 16, 2027 Election Day!</span>
        ) : (
          <span style={{ fontVariantNumeric: 'tabular-nums' }}>
            Jan 16, 2027 in <strong>{countdown.days}d</strong>{' '}
            {String(countdown.hours).padStart(2, '0')}h{' '}
            {String(countdown.minutes).padStart(2, '0')}m{' '}
            {String(countdown.seconds).padStart(2, '0')}s
          </span>
        )}
      </div>
    </header>
  );
}
