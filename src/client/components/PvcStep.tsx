import {
  ArrowRight,
  CheckCircle,
  ClockCountdown,
  HandWaving,
  Prohibit,
} from '@phosphor-icons/react';
import { motion, useReducedMotion } from 'motion/react';
import type { LiveMetricsResponse, PvcStatus } from '../../shared/types';
import { AnimatedNumber } from './AnimatedNumber';

interface PvcStepProps {
  metrics: LiveMetricsResponse | null;
  loading: boolean;
  isEditing?: boolean;
  currentPvcStatus?: PvcStatus | null;
  onCancelEdit?: () => void;
  onSelect: (status: PvcStatus) => void;
  onViewResults: () => void;
}

interface PvcOptionConfig {
  status: PvcStatus;
  title: string;
  pidgin: string;
  detail: string;
  hoverWashClass: string;
  badgeClass: string;
  iconBoxClass: string;
  iconColorClass: string;
  Icon: typeof CheckCircle;
}

const PVC_OPTIONS: readonly PvcOptionConfig[] = [
  {
    status: 'yes',
    title: 'Yes, I have my PVC!',
    pidgin: 'I Get My PVC!',
    detail: 'Card ready in hand and set for January 16.',
    hoverWashClass: 'hover:bg-[#ECFDF3]/55 focus-visible:bg-[#ECFDF3]/55',
    badgeClass: 'bg-[#ECFDF3] text-[#005A35] border-[#008751]/20',
    iconBoxClass: 'bg-[#ECFDF3]',
    iconColorClass: 'text-[#008751]',
    Icon: CheckCircle,
  },
  {
    status: 'no',
    title: "I don't have my PVC yet",
    pidgin: 'No PVC Yet',
    detail: 'Registered or planning to collect it before January 16.',
    hoverWashClass: 'hover:bg-[#FFFBEB]/70 focus-visible:bg-[#FFFBEB]/70',
    badgeClass: 'bg-[#FFFBEB] text-[#92400E] border-[#F59E0B]/30',
    iconBoxClass: 'bg-[#FFFBEB]',
    iconColorClass: 'text-[#D97706]',
    Icon: ClockCountdown,
  },
  {
    status: 'not_registered',
    title: "I didn't do my PVC at all",
    pidgin: 'Never Did PVC',
    detail: "Didn't register at all — still having my say here.",
    hoverWashClass: 'hover:bg-[#EEF2FF]/65 focus-visible:bg-[#EEF2FF]/65',
    badgeClass: 'bg-[#EEF2FF] text-[#3730A3] border-[#6366F1]/25',
    iconBoxClass: 'bg-[#EEF2FF]',
    iconColorClass: 'text-[#4F46E5]',
    Icon: Prohibit,
  },
  {
    status: 'dont_care',
    title: "I don't care about it at all",
    pidgin: 'I No Send',
    detail: 'Not really moved about elections, just here for the vibes.',
    hoverWashClass: 'hover:bg-[#F0F9FF]/70 focus-visible:bg-[#F0F9FF]/70',
    badgeClass: 'bg-[#F0F9FF] text-[#0369A1] border-[#0EA5E9]/25',
    iconBoxClass: 'bg-[#F0F9FF]',
    iconColorClass: 'text-[#0284C7]',
    Icon: HandWaving,
  },
];

export function PvcStep({
  metrics,
  loading,
  isEditing = false,
  currentPvcStatus = null,
  onCancelEdit,
  onSelect,
  onViewResults,
}: PvcStepProps) {
  const prefersReduced = useReducedMotion();
  const total = metrics?.totalVotes ?? 0;
  const pvcYes = metrics?.pvc.yes ?? 0;
  const pvcNo = metrics?.pvc.no ?? 0;
  const pvcNotReg = metrics?.pvc.notRegistered ?? 0;
  const pvcDc = metrics?.pvc.dontCare ?? 0;

  const pct = (value: number) =>
    total > 0 ? Math.round((value / total) * 100) : 0;

  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-10 lg:my-auto lg:py-12">
      {/* Mobile reading order: Headline -> Unified Ballot Sheet -> Live Snapshot.
          Laptop (lg+): Asymmetric 5/7 split, vertically centered and edge-aligned top-to-bottom. */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-stretch lg:gap-x-10 lg:gap-y-7">
        {/* Block A: Headline & concise subtitle */}
        <div className="lg:col-span-5 lg:col-start-1 lg:row-start-1 lg:self-start">
          {isEditing && (
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#008751]/25 bg-[#ECFDF3] px-3 py-1 text-xs font-bold text-[#005A35]">
                Updating your vote · once per day
              </span>
              {onCancelEdit && (
                <button
                  type="button"
                  onClick={onCancelEdit}
                  className="inline-flex cursor-pointer items-center rounded-full border border-[#0C3324]/15 bg-white px-3 py-1 text-xs font-bold text-[#0C3324] transition-colors hover:bg-[#F4F7F5]"
                >
                  Cancel
                </button>
              )}
            </div>
          )}
          <h1 className="font-display text-4xl font-extrabold tracking-tight text-[#0C3324] sm:text-5xl lg:text-[3.4rem] lg:leading-[1.04]">
            {isEditing ? 'Update your PVC status' : 'Do you have your PVC?'}
          </h1>
          <p className="mt-3 max-w-md text-base leading-relaxed text-[#426355] sm:text-lg">
            {isEditing
              ? 'Pick your updated PVC status, then confirm your candidate pick. Your state stays locked.'
              : "PVC or no PVC, everyone can drop a fun pick for January 16, 2027 and watch Nigeria's live numbers update in real time."}
          </p>
        </div>

        {/* Block B: Unified tactile ballot sheet */}
        <motion.div
          initial={prefersReduced ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          className="card-surface flex flex-col overflow-hidden rounded-3xl border border-[#0C3324]/10 bg-white lg:col-span-7 lg:col-start-6 lg:row-span-2 lg:row-start-1"
        >
          <div className="flex items-center justify-between gap-3 border-b border-[#0C3324]/8 bg-[#F8FAF8] px-4 py-3 text-xs font-bold text-[#426355] sm:px-5">
            <span>
              {isEditing
                ? 'Select your new PVC status'
                : 'Pick your PVC status to continue'}
            </span>
            <span className="rounded-full border border-[#0C3324]/10 bg-white px-2.5 py-0.5 text-[#0C3324] whitespace-nowrap">
              Step 1 of 2
            </span>
          </div>

          <div className="flex flex-1 flex-col divide-y divide-[#0C3324]/8">
            {PVC_OPTIONS.map((option, index) => {
              const Icon = option.Icon;
              const isCurrent = isEditing && currentPvcStatus === option.status;
              const liveCount =
                option.status === 'yes'
                  ? pvcYes
                  : option.status === 'no'
                    ? pvcNo
                    : option.status === 'not_registered'
                      ? pvcNotReg
                      : pvcDc;

              return (
                <motion.button
                  key={option.status}
                  type="button"
                  initial={prefersReduced ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.24,
                    delay: index * 0.04,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  onClick={() => onSelect(option.status)}
                  className={`group relative flex min-h-[84px] w-full flex-1 cursor-pointer items-center justify-between gap-3 px-4 py-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#008751]/45 sm:gap-4 sm:px-5 sm:py-4.5 ${
                    isCurrent
                      ? 'bg-[#ECFDF3]/55 ring-2 ring-inset ring-[#008751]/35'
                      : 'bg-white'
                  } ${prefersReduced ? '' : 'active:scale-[0.995]'} ${option.hoverWashClass}`}
                >
                  <div className="flex min-w-0 items-start gap-3 sm:items-center sm:gap-4">
                    <div
                      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl transition-transform duration-200 group-hover:scale-105 ${option.iconBoxClass}`}
                    >
                      <Icon weight="fill" className={`h-6 w-6 sm:h-7 sm:w-7 ${option.iconColorClass}`} />
                    </div>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-display text-base font-extrabold leading-tight text-[#0C3324] sm:text-lg">
                          {option.title}
                        </h2>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold whitespace-nowrap ${option.badgeClass}`}
                        >
                          {option.pidgin}
                        </span>
                        {isCurrent && (
                          <span className="rounded-full bg-[#008751] px-2 py-0.5 text-[10px] font-bold text-white whitespace-nowrap">
                            Current
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs leading-relaxed text-[#426355] sm:text-sm">
                        {option.detail}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2.5 pl-1 sm:gap-3.5 sm:pl-2">
                    <div className="text-right text-xs font-bold text-[#0C3324] tabular-nums">
                      {loading ? (
                        <span className="inline-block h-4 w-12 animate-pulse rounded bg-[#F1F5F2]" />
                      ) : (
                        <div className="flex flex-col items-end leading-tight">
                          <AnimatedNumber
                            value={liveCount}
                            className="font-display text-base font-extrabold sm:text-lg"
                          />
                          <span className="text-[11px] font-semibold text-[#426355]">
                            ({pct(liveCount)}%)
                          </span>
                        </div>
                      )}
                    </div>
                    <span
                      aria-hidden="true"
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F4F7F5] text-[#0C3324] transition-all duration-200 group-hover:translate-x-0.5 group-hover:bg-[#008751] group-hover:text-white"
                    >
                      <ArrowRight weight="bold" className="h-4 w-4" />
                    </span>
                  </div>
                </motion.button>
              );
            })}
          </div>
        </motion.div>

        {/* Block C: Live PVC Pulse snapshot */}
        <div className="card-surface rounded-2xl border border-[#0C3324]/10 bg-white p-5 lg:col-span-5 lg:col-start-1 lg:row-start-2 lg:self-end">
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
                  style={{ width: `${(pvcYes / total) * 100}%` }}
                />
                <div
                  className="h-full bg-[#F59E0B] transition-all duration-500"
                  style={{ width: `${(pvcNo / total) * 100}%` }}
                />
                <div
                  className="h-full bg-[#6366F1] transition-all duration-500"
                  style={{ width: `${(pvcNotReg / total) * 100}%` }}
                />
                <div
                  className="h-full bg-[#0EA5E9] transition-all duration-500"
                  style={{ width: `${(pvcDc / total) * 100}%` }}
                />
              </>
            ) : (
              <div className="h-full w-full bg-[#ECFDF3]" />
            )}
          </div>

          <div className="mt-3.5 grid grid-cols-2 gap-2">
            <div className="flex items-center justify-between rounded-xl bg-[#ECFDF3] px-3 py-2">
              <span className="text-[11px] font-bold text-[#005A35]">Have PVC</span>
              <span className="font-display text-sm font-extrabold text-[#0C3324]">
                <AnimatedNumber value={pvcYes} />{' '}
                <span className="text-[11px] font-bold text-[#005A35]">({pct(pvcYes)}%)</span>
              </span>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-[#FFFBEB] px-3 py-2">
              <span className="text-[11px] font-bold text-[#92400E]">No PVC Yet</span>
              <span className="font-display text-sm font-extrabold text-[#0C3324]">
                <AnimatedNumber value={pvcNo} />{' '}
                <span className="text-[11px] font-bold text-[#92400E]">({pct(pvcNo)}%)</span>
              </span>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-[#EEF2FF] px-3 py-2">
              <span className="text-[11px] font-bold text-[#3730A3]">Never Did</span>
              <span className="font-display text-sm font-extrabold text-[#0C3324]">
                <AnimatedNumber value={pvcNotReg} />{' '}
                <span className="text-[11px] font-bold text-[#3730A3]">({pct(pvcNotReg)}%)</span>
              </span>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-[#F0F9FF] px-3 py-2">
              <span className="text-[11px] font-bold text-[#0369A1]">Don&apos;t Care</span>
              <span className="font-display text-sm font-extrabold text-[#0C3324]">
                <AnimatedNumber value={pvcDc} />{' '}
                <span className="text-[11px] font-bold text-[#0369A1]">({pct(pvcDc)}%)</span>
              </span>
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
