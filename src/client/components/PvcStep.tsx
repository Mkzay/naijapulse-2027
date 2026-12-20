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
    ctaLabel: 'Continue',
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
    ctaLabel: 'Continue',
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
    ctaLabel: 'Continue',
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
    <section className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-10 lg:py-14">
      {/* Mobile reading order: Headline -> 3 Action Cards -> Live Snapshot.
          Laptop (lg+): Asymmetric 5/7 split with Headline + Snapshot on left, 3 horizontal cards on right. */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start lg:gap-x-10 lg:gap-y-7">
        {/* Block A: Headline & concise subtitle */}
        <div className="lg:col-span-5 lg:col-start-1 lg:row-start-1">
          <h1 className="font-display text-4xl font-extrabold tracking-tight text-[#0C3324] sm:text-5xl lg:text-[3.4rem] lg:leading-[1.04]">
            Do you have your PVC?
          </h1>
          <p className="mt-3 max-w-md text-base leading-relaxed text-[#426355] sm:text-lg">
            PVC or no PVC, everyone can drop a fun pick for January 16, 2027 and
            watch Nigeria&apos;s live numbers update in real time.
          </p>
        </div>

        {/* Block B: 3 tactile horizontal PVC choice cards */}
        <div className="flex flex-col gap-3.5 lg:col-span-7 lg:col-start-6 lg:row-span-2 lg:row-start-1">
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
                whileHover={prefersReduced ? undefined : { y: -3 }}
                whileTap={prefersReduced ? undefined : { scale: 0.99 }}
                transition={{
                  duration: 0.28,
                  delay: index * 0.05,
                  ease: [0.22, 1, 0.36, 1],
                }}
                onClick={() => onSelect(option.status)}
                className={`group card-surface card-interactive relative flex min-h-[96px] w-full flex-col overflow-hidden rounded-2xl border border-[#0C3324]/10 bg-white text-left cursor-pointer ${option.hoverBorderClass}`}
              >
                <div className={`h-1.5 w-full ${option.topBarClass}`} aria-hidden="true" />

                <div className="flex flex-1 items-center justify-between gap-4 px-4 py-4 sm:px-6 sm:py-5">
                  <div className="flex min-w-0 items-start gap-3.5 sm:items-center sm:gap-4">
                    <div
                      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl sm:h-14 sm:w-14 ${option.iconBoxClass}`}
                    >
                      <Icon weight="fill" className={`h-7 w-7 sm:h-8 sm:w-8 ${option.iconColorClass}`} />
                    </div>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-display text-lg font-extrabold leading-tight text-[#0C3324] sm:text-xl">
                          {option.title}
                        </h2>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold whitespace-nowrap ${option.badgeClass}`}
                        >
                          {option.pidgin}
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-[#426355] sm:text-sm">
                        {option.detail}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-col items-end justify-center gap-1.5 pl-2">
                    <div className="text-right text-xs font-bold text-[#0C3324]">
                      {loading ? (
                        <span className="inline-block h-4 w-12 animate-pulse rounded bg-[#F1F5F2]" />
                      ) : (
                        <span className="inline-flex items-baseline gap-1 whitespace-nowrap">
                          <AnimatedNumber
                            value={liveCount}
                            className="font-display text-base font-extrabold sm:text-lg"
                          />
                          <span className="hidden text-[#426355] sm:inline">
                            ({pct(liveCount)}%)
                          </span>
                        </span>
                      )}
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-[#008751] transition-transform group-hover:translate-x-1 whitespace-nowrap">
                      <span className="hidden sm:inline">{option.ctaLabel}</span>
                      <ArrowRight weight="bold" className="h-4 w-4" />
                    </span>
                  </div>
                </div>
              </motion.button>
            );
          })}
        </div>

        {/* Block C: Live PVC Pulse snapshot */}
        <div className="card-surface rounded-2xl border border-[#0C3324]/10 bg-white p-5 lg:col-span-5 lg:col-start-1 lg:row-start-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="relative flex h-2.5 w-2.5" aria-hidden="true">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#008751] opacity-65" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#008751]" />
              </span>
              <p className="text-sm font-bold text-[#0C3324]">
                {loading ? (
                  <span>
                    Live pulse:{' '}
                    <span className="inline-block h-4 w-14 animate-pulse rounded bg-[#ECFDF3] align-middle" />
                  </span>
                ) : (
                  <>
                    Out of{' '}
                    <AnimatedNumber value={total} className="text-[#008751]" />{' '}
                    {total === 1 ? 'voter' : 'voters'} so far
                  </>
                )}
              </p>
            </div>

            <button
              type="button"
              onClick={onViewResults}
              className="text-xs font-bold text-[#008751] underline decoration-[#008751]/35 underline-offset-4 transition-colors hover:text-[#005A35] cursor-pointer whitespace-nowrap"
            >
              Peek live results
            </button>
          </div>

          <div className="mt-3.5 flex h-3 w-full overflow-hidden rounded-full bg-[#F1F5F2]">
            {total > 0 ? (
              <>
                <div
                  className="h-full bg-[#008751] transition-all duration-500"
                  style={{ width: `${(metrics!.pvc.yes / total) * 100}%` }}
                />
                <div
                  className="h-full bg-[#F59E0B] transition-all duration-500"
                  style={{ width: `${(metrics!.pvc.no / total) * 100}%` }}
                />
                <div
                  className="h-full bg-[#0EA5E9] transition-all duration-500"
                  style={{ width: `${(metrics!.pvc.dontCare / total) * 100}%` }}
                />
              </>
            ) : (
              <div className="h-full w-full bg-[#ECFDF3]" />
            )}
          </div>

          <div className="mt-3.5 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl bg-[#ECFDF3] px-2 py-2.5">
              <p className="text-[11px] font-bold text-[#005A35]">Have PVC</p>
              <p className="font-display mt-0.5 text-lg font-extrabold text-[#0C3324]">
                <AnimatedNumber value={metrics?.pvc.yes ?? 0} />
              </p>
              <p className="text-[11px] font-semibold text-[#005A35]/85">
                {pct(metrics?.pvc.yes ?? 0)}%
              </p>
            </div>
            <div className="rounded-xl bg-[#FFFBEB] px-2 py-2.5">
              <p className="text-[11px] font-bold text-[#92400E]">No PVC</p>
              <p className="font-display mt-0.5 text-lg font-extrabold text-[#0C3324]">
                <AnimatedNumber value={metrics?.pvc.no ?? 0} />
              </p>
              <p className="text-[11px] font-semibold text-[#92400E]/85">
                {pct(metrics?.pvc.no ?? 0)}%
              </p>
            </div>
            <div className="rounded-xl bg-[#F0F9FF] px-2 py-2.5">
              <p className="text-[11px] font-bold text-[#0369A1]">Don&apos;t Care</p>
              <p className="font-display mt-0.5 text-lg font-extrabold text-[#0C3324]">
                <AnimatedNumber value={metrics?.pvc.dontCare ?? 0} />
              </p>
              <p className="text-[11px] font-semibold text-[#0369A1]/85">
                {pct(metrics?.pvc.dontCare ?? 0)}%
              </p>
            </div>
          </div>

          <p className="mt-3.5 text-[11px] font-medium text-[#426355]">
            Unofficial fun community poll · Not affiliated with INEC.
          </p>
        </div>
      </div>
    </section>
  );
}
