import { useState } from 'react';
import { AnimatedNumber } from './AnimatedNumber';

type PvcGroupKey = 'yes' | 'no' | 'dont_care';

interface PvcArcSummaryProps {
  totalVotes: number;
  pvcYes: number;
  pvcNo: number;
  pvcDontCare: number;
  loading: boolean;
  className?: string;
}

const ARC_RADIUS = 106;
const ARC_LENGTH = Math.PI * ARC_RADIUS; // ~333.009

export function PvcArcSummary({
  totalVotes,
  pvcYes,
  pvcNo,
  pvcDontCare,
  loading,
  className = '',
}: PvcArcSummaryProps) {
  const [hovered, setHovered] = useState<PvcGroupKey | null>(null);

  const pYes = totalVotes > 0 ? Math.round((pvcYes / totalVotes) * 100) : 0;
  const pNo = totalVotes > 0 ? Math.round((pvcNo / totalVotes) * 100) : 0;
  const pDc = totalVotes > 0 ? Math.max(0, 100 - pYes - pNo) : 0;

  const activeCount = [pvcYes, pvcNo, pvcDontCare].filter((v) => v > 0).length;
  const gap = activeCount > 1 ? 4 : 0;

  const lenYes =
    totalVotes === 0 || pvcYes === 0
      ? 0
      : Math.max(0, (pvcYes / totalVotes) * ARC_LENGTH - gap);
  const lenNo =
    totalVotes === 0 || pvcNo === 0
      ? 0
      : Math.max(0, (pvcNo / totalVotes) * ARC_LENGTH - gap);
  const lenDc =
    totalVotes === 0 || pvcDontCare === 0
      ? 0
      : Math.max(0, (pvcDontCare / totalVotes) * ARC_LENGTH - gap);

  const offYes = 0;
  const offNo = totalVotes === 0 ? 0 : -((pvcYes / totalVotes) * ARC_LENGTH);
  const offDc =
    totalVotes === 0 ? 0 : -(((pvcYes + pvcNo) / totalVotes) * ARC_LENGTH);

  const arcOpacity = (key: PvcGroupKey) =>
    hovered && hovered !== key ? 0.22 : 1;

  const colOpacity = (key: PvcGroupKey) =>
    hovered && hovered !== key ? 'opacity-45' : 'opacity-100';

  const groups: ReadonlyArray<{
    key: PvcGroupKey;
    label: string;
    mobileLabel: string;
    count: number;
    percent: number;
    dotColor: string;
    labelClass: string;
  }> = [
    {
      key: 'yes',
      label: 'Have PVC',
      mobileLabel: 'Have PVC',
      count: pvcYes,
      percent: pYes,
      dotColor: '#008751',
      labelClass: 'text-[#005A35]',
    },
    {
      key: 'no',
      label: 'No PVC Yet',
      mobileLabel: 'No PVC',
      count: pvcNo,
      percent: pNo,
      dotColor: '#F59E0B',
      labelClass: 'text-[#92400E]',
    },
    {
      key: 'dont_care',
      label: "Don't Care",
      mobileLabel: "Don't Care",
      count: pvcDontCare,
      percent: pDc,
      dotColor: '#0EA5E9',
      labelClass: 'text-[#0369A1]',
    },
  ];

  return (
    <div
      className={`card-surface flex flex-col justify-between rounded-2xl border border-[#0C3324]/10 bg-white p-4 sm:p-6 ${className}`}
    >
      {/* Top: Semi-Circle Arc Gauge + Plain-English Narrative */}
      <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center sm:gap-6">
        <div className="relative mx-auto w-full max-w-[235px] shrink-0 sm:mx-0">
          <svg
            viewBox="0 0 260 144"
            className="block w-full overflow-visible"
            role="img"
            aria-label={`PVC Readiness: ${totalVotes} total voters, ${pYes}% have PVC, ${pNo}% no PVC yet, ${pDc}% don't care`}
          >
            {/* Base track */}
            <path
              d="M 24 130 A 106 106 0 0 1 236 130"
              fill="none"
              stroke="#ECFDF3"
              strokeWidth={22}
              strokeLinecap="round"
            />
            {/* Emerald: Have PVC */}
            <path
              d="M 24 130 A 106 106 0 0 1 236 130"
              fill="none"
              stroke="#008751"
              strokeWidth={22}
              strokeLinecap="butt"
              strokeDasharray={`${lenYes} 400`}
              strokeDashoffset={offYes}
              style={{ opacity: arcOpacity('yes') }}
              className="transition-[stroke-dasharray,stroke-dashoffset,opacity] duration-500 ease-out"
            />
            {/* Sun Amber: No PVC Yet */}
            <path
              d="M 24 130 A 106 106 0 0 1 236 130"
              fill="none"
              stroke="#F59E0B"
              strokeWidth={22}
              strokeLinecap="butt"
              strokeDasharray={`${lenNo} 400`}
              strokeDashoffset={offNo}
              style={{ opacity: arcOpacity('no') }}
              className="transition-[stroke-dasharray,stroke-dashoffset,opacity] duration-500 ease-out"
            />
            {/* Lagoon Sky: Don't Care */}
            <path
              d="M 24 130 A 106 106 0 0 1 236 130"
              fill="none"
              stroke="#0EA5E9"
              strokeWidth={22}
              strokeLinecap="butt"
              strokeDasharray={`${lenDc} 400`}
              strokeDashoffset={offDc}
              style={{ opacity: arcOpacity('dont_care') }}
              className="transition-[stroke-dasharray,stroke-dashoffset,opacity] duration-500 ease-out"
            />
          </svg>

          {/* Centered readout nestled inside the arch */}
          <div className="pointer-events-none absolute inset-x-0 bottom-1 flex flex-col items-center">
            {loading ? (
              <span className="inline-block h-9 w-20 animate-pulse rounded-lg bg-[#ECFDF3]" />
            ) : (
              <AnimatedNumber
                value={totalVotes}
                className="font-display text-3xl font-extrabold leading-none text-[#0C3324] sm:text-4xl"
              />
            )}
            <span className="mt-1 text-[10px] font-bold tracking-wider text-[#426355] uppercase">
              Total Voters
            </span>
          </div>
        </div>

        <div className="w-full min-w-0 flex-1 text-center sm:text-left">
          <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
            <h2 className="font-display text-lg font-extrabold text-[#0C3324] sm:text-xl">
              PVC Readiness
            </h2>
            <span className="rounded-full border border-[#008751]/20 bg-[#ECFDF3] px-2.5 py-0.5 text-xs font-bold text-[#005A35]">
              {pYes}% have PVC
            </span>
          </div>

          <p className="mt-2 text-xs leading-relaxed text-[#426355] sm:text-sm">
            {loading ? (
              <span className="inline-block h-4 w-full max-w-md animate-pulse rounded bg-[#ECFDF3]" />
            ) : totalVotes > 0 ? (
              <>
                Out of{' '}
                <strong className="font-extrabold text-[#0C3324]">
                  <AnimatedNumber value={totalVotes} />
                </strong>{' '}
                {totalVotes === 1 ? 'person who voted' : 'people who voted'}:{' '}
                <span className="inline-flex items-center gap-1 font-extrabold text-[#0C3324]">
                  <span className="inline-block h-2 w-2 rounded-full bg-[#008751]" />
                  <AnimatedNumber value={pvcYes} />
                </span>{' '}
                have PVC ({pYes}%),{' '}
                <span className="inline-flex items-center gap-1 font-extrabold text-[#0C3324]">
                  <span className="inline-block h-2 w-2 rounded-full bg-[#F59E0B]" />
                  <AnimatedNumber value={pvcNo} />
                </span>{' '}
                don&apos;t have PVC ({pNo}%), and{' '}
                <span className="inline-flex items-center gap-1 font-extrabold text-[#0C3324]">
                  <span className="inline-block h-2 w-2 rounded-full bg-[#0EA5E9]" />
                  <AnimatedNumber value={pvcDontCare} />
                </span>{' '}
                don&apos;t care ({pDc}%).
              </>
            ) : (
              <>
                <strong className="font-extrabold text-[#0C3324]">0 people</strong>{' '}
                have voted so far — be the first to share your PVC status and
                pick!
              </>
            )}
          </p>
        </div>
      </div>

      {/* Bottom: Borderless 3-column hairline-divided ledger (zero nested boxes) */}
      <div className="mt-5 grid grid-cols-3 divide-x divide-[#0C3324]/12 border-t border-[#0C3324]/10 pt-4">
        {groups.map((group) => (
          <button
            key={group.key}
            type="button"
            onMouseEnter={() => setHovered(group.key)}
            onMouseLeave={() => setHovered(null)}
            onFocus={() => setHovered(group.key)}
            onBlur={() => setHovered(null)}
            className={`group flex cursor-pointer flex-col items-start px-2.5 text-left transition-opacity first:pl-0 last:pr-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#008751] sm:px-4 ${colOpacity(group.key)}`}
          >
            <span className="flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: group.dotColor }}
                aria-hidden="true"
              />
              <span className={`truncate text-[11px] font-bold sm:text-xs ${group.labelClass}`}>
                <span className="sm:hidden">{group.mobileLabel}</span>
                <span className="hidden sm:inline">{group.label}</span>
              </span>
            </span>

            {loading ? (
              <span className="mt-1.5 inline-block h-7 w-14 animate-pulse rounded bg-[#F1F5F2]" />
            ) : (
              <AnimatedNumber
                value={group.count}
                className="font-display mt-1 text-2xl font-extrabold leading-none text-[#0C3324] sm:text-3xl"
              />
            )}

            <span className="mt-1 text-[11px] font-semibold text-[#426355] sm:text-xs">
              <span className="sm:hidden">{group.percent}%</span>
              <span className="hidden sm:inline">
                {group.percent}% of {totalVotes.toLocaleString('en-NG')}
              </span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
