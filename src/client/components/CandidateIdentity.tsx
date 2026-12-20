import { useState } from 'react';
import { Question } from '@phosphor-icons/react';

function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ''}${parts[parts.length - 1]![0] ?? ''}`.toUpperCase();
}

interface CandidateAvatarProps {
  name: string;
  photoUrl?: string;
  badgeColor: string;
  isUndecided?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

const AVATAR_SIZE_CLASS = {
  sm: 'h-11 w-11 rounded-xl text-sm',
  md: 'h-14 w-14 rounded-xl text-base',
  lg: 'h-16 w-16 rounded-2xl text-lg',
} as const;

export function CandidateAvatar({
  name,
  photoUrl,
  badgeColor,
  isUndecided,
  size = 'md',
}: CandidateAvatarProps) {
  const [failed, setFailed] = useState(false);
  const showImage = Boolean(photoUrl) && !failed;
  const sizeClass = AVATAR_SIZE_CLASS[size];

  if (isUndecided) {
    return (
      <div
        className={`flex shrink-0 items-center justify-center border-2 border-[#0C3324]/12 bg-[#F1F5F2] text-[#476659] shadow-xs ${sizeClass}`}
        aria-hidden="true"
      >
        <Question weight="bold" className={size === 'sm' ? 'h-5 w-5' : 'h-7 w-7'} />
      </div>
    );
  }

  if (showImage) {
    return (
      <div
        className={`shrink-0 overflow-hidden border-2 border-white bg-[#F1F5F2] shadow-sm ring-1 ring-[#0C3324]/12 ${sizeClass}`}
      >
        <img
          src={photoUrl}
          alt={name}
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover object-top"
        />
      </div>
    );
  }

  return (
    <div
      className={`font-display flex shrink-0 items-center justify-center border-2 border-white font-extrabold text-white shadow-sm ring-1 ring-[#0C3324]/10 ${sizeClass}`}
      style={{ backgroundColor: badgeColor }}
      aria-hidden="true"
    >
      {getInitials(name)}
    </div>
  );
}

interface PartyLogoBadgeProps {
  partyAcronym: string;
  partyName: string;
  partyLogoUrl?: string;
  badgeColor: string;
  size?: 'sm' | 'md';
}

export function PartyLogoBadge({
  partyAcronym,
  partyName,
  partyLogoUrl,
  badgeColor,
  size = 'md',
}: PartyLogoBadgeProps) {
  const [failed, setFailed] = useState(false);
  const showLogo = Boolean(partyLogoUrl) && !failed;

  const logoBoxClass =
    size === 'sm'
      ? 'h-7 w-7 rounded-lg p-0.5'
      : 'h-9 w-9 rounded-lg p-0.5';

  const pillClass =
    size === 'sm'
      ? 'rounded-md px-1.5 py-0.5 text-[10px]'
      : 'rounded-md px-2 py-0.5 text-[11px]';

  return (
    <span className="inline-flex shrink-0 items-center gap-1.5">
      {showLogo && (
        <span
          className={`flex shrink-0 items-center justify-center overflow-hidden border border-[#0C3324]/15 bg-white shadow-xs ${logoBoxClass}`}
        >
          <img
            src={partyLogoUrl}
            alt={`${partyName} (${partyAcronym}) logo`}
            loading="lazy"
            decoding="async"
            onError={() => setFailed(true)}
            className="h-full w-full object-contain"
          />
        </span>
      )}
      <span
        className={`inline-flex shrink-0 items-center font-extrabold tracking-wide text-white shadow-xs ${pillClass}`}
        style={{ backgroundColor: badgeColor }}
      >
        {partyAcronym}
      </span>
    </span>
  );
}
