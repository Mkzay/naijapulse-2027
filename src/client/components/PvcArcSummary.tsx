import { useState } from 'react';
import { AnimatedNumber } from './AnimatedNumber';

type PvcGroupKey = 'yes' | 'no' | 'not_registered' | 'dont_care';

interface PvcArcSummaryProps {
  totalVotes: number;
  pvcYes: number;
  pvcNo: number;
  pvcNotRegistered: number;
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
  pvcNotRegistered,
  pvcDontCare,
  loading,
  className = '',
}: PvcArcSummaryProps) {
  const [hovered, setHovered] = useState<PvcGroupKey | null>(null);

  const pYes = totalVotes > 0 ? Math.round((pvcYes / totalVotes) * 100) : 0;
  const pNo = totalVotes > 0 ? Math.round((pvcNo / totalVotes) * 100) : 0;
  const pNotReg =
    totalVotes > 0 ? Math.round((pvcNotRegistered / totalVotes) * 100) : 0;
  const pDc =
    totalVotes > 0 ? Math.max(0, 100 - pYes - pNo - pNotReg) : 0;

  const activeCount = [pvcYes, pvcNo, pvcNotRegistered, pvcDontCare].filter(
    (v) => v > 0,
  ).length;
  const gap = activeCount > 1 ? 4 : 0;

  const segLen = (val: number) =>
    totalVotes === 0 || val === 0
      ? 0
      : Math.max(0, (val / totalVotes) * ARC_LENGTH - gap);

  const lenYes = segLen(pvcYes);
  const lenNo = segLen(pvcNo);
  const lenNotReg = segLen(pvcNotRegistered);
  const lenDc = segLen(pvcDontCare);

  const offYes = 0;
  const offNo = totalVotes === 0 ? 0 : -((pvcYes / totalVotes) * ARC_LENGTH);
  const offNotReg =
    totalVotes === 0 ? 0 : -(((pvcYes + pvcNo) / totalVotes) * ARC_LENGTH);
  const offDc =
    totalVotes === 0
      ? 0
      : -(((pvcYes + pvcNo + pvcNotRegistered) / totalVotes) * ARC_LENGTH);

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
      mobileLabel: 'No PVC Yet',
      count: pvcNo,
      percent: pNo,
      dotColor: '#F59E0B',
      labelClass: 'text-[#92400E]',
    },
    {
      key: 'not_registered',
      label: 'Never Did',
      mobileLabel: 'Never Did',
      count: pvcNotRegistered,
      percent: pNotReg,
      dotColor: '#6366F1',
      labelClass: 'text-[#3730A3]',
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
            aria-label={`PVC Readiness: ${totalVotes} total voters, ${pYes}% have PVC, ${pNo}% no PVC yet, ${pNotReg}% never did PVC, ${pDc}% don't care`}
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
            {/* Royal Indigo: Never Did PVC */}
            <path
              d="M 24 130 A 106 106 0 0 1 236 130"
              fill="none"
              stroke="#6366F1"
              strokeWidth={22}
              strokeLinecap="butt"
              strokeDasharray={`${lenNotReg} 400`}
              strokeDashoffset={offNotReg}
              style={{ opacity: arcOpacity('not_registered') }}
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
                don&apos;t have it yet ({pNo}%),{' '}
                <span className="inline-flex items-center gap-1 font-extrabold text-[#0C3324]">
                  <span className="inline-block h-2 w-2 rounded-full bg-[#6366F1]" />
                  <AnimatedNumber value={pvcNotRegistered} />
                </span>{' '}
                didn&apos;t do PVC ({pNotReg}%), and{' '}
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

      {/* Bottom: Borderless hairline-divided ledger (2x2 on phone, 4-col on tablet/desktop) */}
      <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-4 border-t border-[#0C3324]/10 pt-4 sm:grid-cols-4 sm:gap-0 sm:divide-x sm:divide-[#0C3324]/12">
        {groups.map((group) => (
          <button
            key={group.key}
            type="button"
            onMouseEnter={() => setHovered(group.key)}
            onMouseLeave={() => setHovered(null)}
            onFocus={() => setHovered(group.key)}
            onBlur={() => setHovered(null)}
            className={`group flex cursor-pointer flex-col items-start text-left transition-opacity focus:outline-none focus-visible:ring-2 focus-visible:ring-[#008751] sm:px-3.5 sm:first:pl-0 sm:last:pr-0 ${colOpacity(group.key)}`}
          >
            <span className="flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: group.dotColor }}
                aria-hidden="true"
              />
              <span className={`truncate text-xs font-bold ${group.labelClass}`}>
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

            <span className="mt-1 text-xs font-semibold text-[#426355]">
              {group.percent}% of {totalVotes.toLocaleString('en-NG')}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
