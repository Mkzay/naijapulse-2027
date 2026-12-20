import {
  ArrowRight,
  CheckCircle,
  ClockCountdown,
  HandWaving,
} from '@phosphor-icons/react';
import { motion, useReducedMotion } from 'motion/react';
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
  topBarClass: string;
  hoverBorderClass: string;
  badgeClass: string;
  iconBoxClass: string;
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
    topBarClass: 'bg-[#008751]',
    hoverBorderClass: 'hover:border-[#008751]/55',
    badgeClass: 'bg-[#ECFDF3] text-[#005A35] border-[#008751]/20',
    iconBoxClass: 'bg-[#ECFDF3]',
    iconColorClass: 'text-[#008751]',
    ctaLabel: 'Pick candidate',
    Icon: CheckCircle,
  },
  {
    status: 'no',
    title: "No, I don't have my PVC",
    pidgin: 'No PVC Yet',
    detail: 'Still having my say in the 2027 community pulse.',
    topBarClass: 'bg-[#F59E0B]',
    hoverBorderClass: 'hover:border-[#F59E0B]/65',
    badgeClass: 'bg-[#FFFBEB] text-[#92400E] border-[#F59E0B]/30',
    iconBoxClass: 'bg-[#FFFBEB]',
    iconColorClass: 'text-[#D97706]',
    ctaLabel: 'Pick candidate',
    Icon: ClockCountdown,
  },
  {
    status: 'dont_care',
    title: "I don't care about voting",
    pidgin: 'I No Send',
    detail: 'Not really moved about elections, just here for the vibes.',
    topBarClass: 'bg-[#0EA5E9]',
    hoverBorderClass: 'hover:border-[#0EA5E9]/60',
    badgeClass: 'bg-[#F0F9FF] text-[#0369A1] border-[#0EA5E9]/25',
    iconBoxClass: 'bg-[#F0F9FF]',
    iconColorClass: 'text-[#0284C7]',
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
  const prefersReduced = useReducedMotion();
  const total = metrics?.totalVotes ?? 0;
  const pct = (value: number) =>
    total > 0 ? Math.round((value / total) * 100) : 0;

  return (
    <section className="mx-auto flex w-full max-w-5xl flex-col px-4 py-8 sm:px-6 sm:py-12">
      <div className="max-w-2xl">
        <h1 className="font-display text-4xl font-extrabold tracking-tight text-[#0C3324] sm:text-5xl lg:text-6xl lg:leading-[1.06]">
          Do you have your PVC?
        </h1>
        <p className="mt-3 max-w-xl text-base leading-relaxed text-[#426355] sm:text-lg">
          PVC or no PVC, everyone can drop a fun pick for the January 16, 2027
          presidential pulse and watch Nigeria&apos;s live numbers roll in.
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-5">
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
              initial={prefersReduced ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              whileHover={prefersReduced ? undefined : { y: -4 }}
              whileTap={prefersReduced ? undefined : { scale: 0.985 }}
              transition={{
                duration: 0.3,
                delay: index * 0.05,
                ease: [0.22, 1, 0.36, 1],
              }}
              onClick={() => onSelect(option.status)}
              className={`group card-surface card-interactive relative flex flex-col justify-between overflow-hidden rounded-2xl border border-[#0C3324]/10 bg-white text-left cursor-pointer ${option.hoverBorderClass}`}
            >
              <div className={`h-2 w-full ${option.topBarClass}`} aria-hidden="true" />

              <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div
                      className={`flex h-12 w-12 items-center justify-center rounded-xl ${option.iconBoxClass}`}
                    >
                      <Icon weight="fill" className={`h-7 w-7 ${option.iconColorClass}`} />
                    </div>
                    <span
                      className={`rounded-full border px-3 py-1 text-xs font-bold whitespace-nowrap ${option.badgeClass}`}
                    >
                      {option.pidgin}
                    </span>
                  </div>

                  <h2 className="font-display mt-5 text-2xl font-extrabold leading-tight text-[#0C3324]">
                    {option.title}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-[#426355]">
                    {option.detail}
                  </p>
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-[#0C3324]/8 pt-4">
                  <div className="text-xs font-bold text-[#0C3324]">
                    {loading ? (
                      <span className="inline-block h-4 w-20 animate-pulse rounded bg-[#F1F5F2]" />
                    ) : (
                      <span className="inline-flex items-baseline gap-1">
                        <AnimatedNumber
                          value={liveCount}
                          className="font-display text-base font-extrabold"
                        />
                        <span className="text-[#426355]">
                          ({pct(liveCount)}%)
                        </span>
                      </span>
                    )}
                  </div>

                  <span className="inline-flex items-center gap-1 text-sm font-bold text-[#008751] transition-transform group-hover:translate-x-1 whitespace-nowrap">
                    {option.ctaLabel}
                    <ArrowRight weight="bold" className="h-4 w-4" />
                  </span>
                </div>
              </div>
            </motion.button>
          );
        })}
      </div>

      {/* Live PVC pulse teaser bar */}
      <div className="card-surface mt-7 rounded-2xl border border-[#0C3324]/10 bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="relative flex h-2.5 w-2.5" aria-hidden="true">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#008751] opacity-65" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#008751]" />
            </span>
            <p className="text-sm font-bold text-[#0C3324]">
              {loading ? (
                <span>
                  Live PVC Pulse:{' '}
                  <span className="inline-block h-4 w-16 animate-pulse rounded bg-[#ECFDF3] align-middle" />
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
            className="text-sm font-bold text-[#008751] underline decoration-[#008751]/35 underline-offset-4 transition-colors hover:text-[#005A35] cursor-pointer whitespace-nowrap"
          >
            Peek live leaderboard
          </button>
        </div>

        <div className="mt-3.5 flex h-3.5 w-full overflow-hidden rounded-full bg-[#F1F5F2]">
          {total > 0 ? (
            <>
              <div
                className="h-full bg-[#008751] transition-all duration-500"
                style={{ width: `${(metrics!.pvc.yes / total) * 100}%` }}
                title={`Have PVC: ${metrics!.pvc.yes}`}
              />
              <div
                className="h-full bg-[#F59E0B] transition-all duration-500"
                style={{ width: `${(metrics!.pvc.no / total) * 100}%` }}
                title={`No PVC: ${metrics!.pvc.no}`}
              />
              <div
                className="h-full bg-[#0EA5E9] transition-all duration-500"
                style={{ width: `${(metrics!.pvc.dontCare / total) * 100}%` }}
                title={`Don't Care: ${metrics!.pvc.dontCare}`}
              />
            </>
          ) : (
            <div className="h-full w-full bg-[#ECFDF3]" />
          )}
        </div>

        <div className="mt-3.5 flex flex-wrap gap-x-5 gap-y-1.5 text-xs font-semibold text-[#426355]">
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
            <span className="h-2.5 w-2.5 rounded-full bg-[#F59E0B]" />
            <span>
              No PVC yet:{' '}
              <strong className="text-[#0C3324]">
                <AnimatedNumber value={metrics?.pvc.no ?? 0} /> ({pct(metrics?.pvc.no ?? 0)}%)
              </strong>
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#0EA5E9]" />
            <span>
              Don&apos;t care:{' '}
              <strong className="text-[#0C3324]">
                <AnimatedNumber value={metrics?.pvc.dontCare ?? 0} /> ({pct(metrics?.pvc.dontCare ?? 0)}%)
              </strong>
            </span>
          </span>
          <span className="ml-auto text-[11px] text-[#426355]">
            Unofficial fun community poll · Not affiliated with INEC
          </span>
        </div>
      </div>
    </section>
  );
}
