import {
  ArrowRight,
  CheckCircle,
  ClockCountdown,
  HandWaving,
  Sparkle,
} from '@phosphor-icons/react';
import { motion } from 'motion/react';
import type { LiveMetricsResponse, PvcStatus } from '../../shared/types';
import { AnimatedNumber } from './AnimatedNumber';

interface PvcStepProps {
  metrics: LiveMetricsResponse | null;
  loading: boolean;
  onSelect: (status: PvcStatus) => void;
  onViewResults: () => void;
}

interface PvcCardConfig {
  status: PvcStatus;
  title: string;
  pidgin: string;
  detail: string;
  bgClass: string;
  borderClass: string;
  badgeBgClass: string;
  badgeTextClass: string;
  shadowClass: string;
  iconBgClass: string;
  iconColorClass: string;
  ctaLabel: string;
  Icon: typeof CheckCircle;
}

const PVC_OPTIONS: readonly PvcCardConfig[] = [
  {
    status: 'yes',
    title: 'Yes, I have my PVC!',
    pidgin: 'I Get My PVC!',
    detail: 'Card ready in hand and set for January 16.',
    bgClass: 'bg-[#E8F8F0] hover:bg-[#DCF4E8]',
    borderClass: 'border-[#008751]',
    badgeBgClass: 'bg-[#008751]',
    badgeTextClass: 'text-white',
    shadowClass: 'card-tactile-emerald',
    iconBgClass: 'bg-white',
    iconColorClass: 'text-[#008751]',
    ctaLabel: 'Pick candidate',
    Icon: CheckCircle,
  },
  {
    status: 'no',
    title: "No, I don't have my PVC",
    pidgin: 'No PVC Yet',
    detail: "Still having my say in the 2027 community pulse.",
    bgClass: 'bg-[#FFF7D6] hover:bg-[#FFEFB5]',
    borderClass: 'border-[#D99B00]',
    badgeBgClass: 'bg-[#D99B00]',
    badgeTextClass: 'text-white',
    shadowClass: 'card-tactile-marigold',
    iconBgClass: 'bg-white',
    iconColorClass: 'text-[#B37C00]',
    ctaLabel: 'Pick candidate',
    Icon: ClockCountdown,
  },
  {
    status: 'dont_care',
    title: "I don't care about voting",
    pidgin: 'I No Send',
    detail: 'Not really moved about elections, just here for the vibes.',
    bgClass: 'bg-[#FFEDE8] hover:bg-[#FFE0D7]',
    borderClass: 'border-[#F25C3B]',
    badgeBgClass: 'bg-[#D94322]',
    badgeTextClass: 'text-white',
    shadowClass: 'card-tactile-coral',
    iconBgClass: 'bg-white',
    iconColorClass: 'text-[#D94322]',
    ctaLabel: 'Still cast pulse',
    Icon: HandWaving,
  },
];

export function PvcStep({
  metrics,
  loading,
  onSelect,
  onViewResults,
}: PvcStepProps) {
  const total = metrics?.totalVotes ?? 0;
  const pct = (value: number) =>
    total > 0 ? Math.round((value / total) * 100) : 0;

  return (
    <section className="mx-auto flex w-full max-w-5xl flex-col px-4 py-8 sm:px-6 sm:py-12">
      <div className="max-w-2xl">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#008751]/25 bg-[#E8F8F0] px-3.5 py-1 text-xs font-bold text-[#005A35]">
          <Sparkle weight="fill" className="h-3.5 w-3.5 text-[#008751]" />
          <span>Step 1 of 2 · Fun 2027 Election Pulse</span>
        </span>

        <h1 className="font-display mt-4 text-4xl font-extrabold tracking-tight text-[#0C3324] sm:text-5xl lg:text-6xl lg:leading-[1.05]">
          Do you have your PVC?
        </h1>
        <p className="mt-3 max-w-xl text-base leading-relaxed text-[#3B5C4E] sm:text-lg">
          PVC or no PVC, everyone can drop a fun pick for the January 16, 2027
          presidential pulse and watch Nigeria&apos;s live numbers roll in.
        </p>
      </div>

      <div className="mt-7 grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-5">
        {PVC_OPTIONS.map((option, index) => {
          const Icon = option.Icon;
          const liveCount =
            option.status === 'yes'
              ? metrics?.pvc.yes ?? 0
              : option.status === 'no'
                ? metrics?.pvc.no ?? 0
                : metrics?.pvc.dontCare ?? 0;

          return (
            <motion.button
              key={option.status}
              type="button"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.35,
                delay: index * 0.06,
                ease: [0.22, 1, 0.36, 1],
              }}
              onClick={() => onSelect(option.status)}
              className={`group flex flex-col justify-between rounded-2xl border-2 p-5 text-left transition-all duration-150 active:translate-y-[2px] cursor-pointer sm:p-6 ${option.bgClass} ${option.borderClass} ${option.shadowClass}`}
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div
                    className={`flex h-12 w-12 items-center justify-center rounded-xl border border-black/5 shadow-sm ${option.iconBgClass}`}
                  >
                    <Icon weight="fill" className={`h-7 w-7 ${option.iconColorClass}`} />
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-bold whitespace-nowrap ${option.badgeBgClass} ${option.badgeTextClass}`}
                  >
                    {option.pidgin}
                  </span>
                </div>

                <h2 className="font-display mt-5 text-2xl font-extrabold leading-tight text-[#0C3324]">
                  {option.title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#3B5C4E]">
                  {option.detail}
                </p>
              </div>

              <div className="mt-6 flex items-center justify-between border-t border-[#0C3324]/10 pt-4">
                <div className="text-xs font-bold text-[#0C3324]">
                  {loading ? (
                    <span className="inline-block h-4 w-20 animate-pulse rounded bg-white/70" />
                  ) : (
                    <span className="inline-flex items-baseline gap-1">
                      <AnimatedNumber
                        value={liveCount}
                        className="font-display text-base font-extrabold"
                      />
                      <span className="text-[#3B5C4E]">
                        ({pct(liveCount)}%)
                      </span>
                    </span>
                  )}
                </div>

                <span className="inline-flex items-center gap-1 text-sm font-bold text-[#0C3324] transition-transform group-hover:translate-x-1 whitespace-nowrap">
                  {option.ctaLabel}
                  <ArrowRight weight="bold" className="h-4 w-4" />
                </span>
              </div>
            </motion.button>
          );
        })}
      </div>

      {/* Live PVC pulse teaser bar */}
      <div className="card-tactile mt-7 rounded-2xl border border-[#008751]/15 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="relative flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#008751] opacity-75" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#008751]" />
            </span>
            <p className="text-sm font-bold text-[#0C3324]">
              {loading ? (
                <span>
                  Live PVC Pulse:{' '}
                  <span className="inline-block h-4 w-16 animate-pulse rounded bg-[#E8F8F0] align-middle" />
                </span>
              ) : (
                <>
                  Out of{' '}
                  <AnimatedNumber value={total} className="text-[#008751]" />{' '}
                  {total === 1 ? 'person who voted' : 'people who voted'} so far:
                </>
              )}
            </p>
          </div>

          <button
            type="button"
            onClick={onViewResults}
            className="text-sm font-bold text-[#008751] underline decoration-[#008751]/40 underline-offset-4 transition-colors hover:text-[#005A35] cursor-pointer whitespace-nowrap"
          >
            Peek live leaderboard
          </button>
        </div>

        <div className="mt-3 flex h-3.5 w-full overflow-hidden rounded-full bg-[#F1F5F2]">
          {total > 0 ? (
            <>
              <div
                className="h-full bg-[#008751] transition-all duration-500"
                style={{ width: `${(metrics!.pvc.yes / total) * 100}%` }}
                title={`Have PVC: ${metrics!.pvc.yes}`}
              />
              <div
                className="h-full bg-[#F5B700] transition-all duration-500"
                style={{ width: `${(metrics!.pvc.no / total) * 100}%` }}
                title={`No PVC: ${metrics!.pvc.no}`}
              />
              <div
                className="h-full bg-[#F25C3B] transition-all duration-500"
                style={{ width: `${(metrics!.pvc.dontCare / total) * 100}%` }}
                title={`Don't Care: ${metrics!.pvc.dontCare}`}
              />
            </>
          ) : (
            <div className="h-full w-full bg-[repeating-linear-gradient(45deg,#E8F8F0,#E8F8F0_10px,#FFF7D6_10px,#FFF7D6_20px)]" />
          )}
        </div>

        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-xs font-semibold text-[#3B5C4E]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#008751]" />
            <span>
              Have PVC:{' '}
              <strong className="text-[#0C3324]">
                <AnimatedNumber value={metrics?.pvc.yes ?? 0} /> ({pct(metrics?.pvc.yes ?? 0)}%)
              </strong>
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#F5B700]" />
            <span>
              No PVC yet:{' '}
              <strong className="text-[#0C3324]">
                <AnimatedNumber value={metrics?.pvc.no ?? 0} /> ({pct(metrics?.pvc.no ?? 0)}%)
              </strong>
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#F25C3B]" />
            <span>
              Don&apos;t care:{' '}
              <strong className="text-[#0C3324]">
                <AnimatedNumber value={metrics?.pvc.dontCare ?? 0} /> ({pct(metrics?.pvc.dontCare ?? 0)}%)
              </strong>
            </span>
          </span>
          <span className="ml-auto text-[11px] text-[#3B5C4E]">
            Unofficial fun community poll · Not affiliated with INEC
          </span>
        </div>
      </div>
    </section>
  );
}
