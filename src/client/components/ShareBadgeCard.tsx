import { useCallback, useState } from 'react';
import {
  Check,
  Copy,
  DownloadSimple,
  PencilSimple,
  ShieldCheck,
  SnapchatLogo,
  WhatsappLogo,
  XLogo,
} from '@phosphor-icons/react';
import { CANDIDATE_MAP } from '../../shared/candidates';
import { STATE_MAP } from '../../shared/states';
import type { LocalVoteRecord } from '../hooks/useVoterState';
import { useElectionCountdown } from '../hooks/useElectionCountdown';

interface ShareBadgeCardProps {
  voteRecord: LocalVoteRecord;
  canEditToday: boolean;
  onEditVote: () => void;
}

const BADGE_COPY = {
  yes: {
    headline: 'PVC READY!',
    subline: 'I Get My PVC for 2027',
    accent: '#008751',
    soft: '#ECFDF3',
  },
  no: {
    headline: 'NO PVC YET',
    subline: 'Checked In for 2027 Pulse',
    accent: '#D97706',
    soft: '#FFFBEB',
  },
  not_registered: {
    headline: 'NEVER DID PVC',
    subline: 'Still Dropped My 2027 Pulse',
    accent: '#4F46E5',
    soft: '#EEF2FF',
  },
  dont_care: {
    headline: 'JUST VIBING',
    subline: 'Drop My Pulse, No Stress',
    accent: '#0284C7',
    soft: '#F0F9FF',
  },
} as const;

function drawBadgeCanvas(
  voteRecord: LocalVoteRecord,
  daysLeft: number,
  showCandidate: boolean,
): HTMLCanvasElement {
  const size = 1080;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const badge = BADGE_COPY[voteRecord.pvcStatus];
  const candidate = CANDIDATE_MAP.get(voteRecord.candidateId);
  const state = voteRecord.stateCode ? STATE_MAP.get(voteRecord.stateCode) : null;

  // Warm sunlit background
  ctx.fillStyle = '#FCFAF4';
  ctx.fillRect(0, 0, size, size);

  // Subtle decorative glow circles
  ctx.fillStyle = 'rgba(0, 135, 81, 0.08)';
  ctx.beginPath();
  ctx.arc(140, 180, 260, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(245, 183, 0, 0.14)';
  ctx.beginPath();
  ctx.arc(960, 900, 300, 0, Math.PI * 2);
  ctx.fill();

  // Top & bottom Ankara ribbon bands
  const colors = ['#008751', '#FFFFFF', '#F5B700', '#FFFFFF', '#008751', '#0EA5E9'];
  const stripeW = 45;
  for (let x = 0; x < size; x += stripeW) {
    ctx.fillStyle = colors[(x / stripeW) % colors.length]!;
    ctx.fillRect(x, 0, stripeW, 34);
    ctx.fillRect(x, size - 34, stripeW, 34);
  }

  // Main white ticket card
  const cardX = 86;
  const cardY = 96;
  const cardW = size - 172;
  const cardH = size - 192;
  ctx.fillStyle = 'rgba(12, 51, 36, 0.10)';
  ctx.beginPath();
  ctx.roundRect(cardX + 10, cardY + 14, cardW, cardH, 48);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = badge.accent;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.roundRect(cardX, cardY, cardW, cardH, 48);
  ctx.fill();
  ctx.stroke();

  // Mini Nigerian flag pill
  const flagX = size / 2 - 48;
  const flagY = 166;
  ctx.fillStyle = '#008751';
  ctx.fillRect(flagX, flagY, 32, 46);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(flagX + 32, flagY, 32, 46);
  ctx.fillStyle = '#008751';
  ctx.fillRect(flagX + 64, flagY, 32, 46);
  ctx.strokeStyle = '#0C3324';
  ctx.lineWidth = 3;
  ctx.strokeRect(flagX, flagY, 96, 46);

  // Brand title
  ctx.textAlign = 'center';
  ctx.fillStyle = '#0C3324';
  ctx.font = '800 54px "Bricolage Grotesque", system-ui, sans-serif';
  ctx.fillText('NAIJAPULSE 2027', size / 2, 286);

  ctx.fillStyle = '#3B5C4E';
  ctx.font = '600 30px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('I CHECKED IN FOR JAN 16, 2027!', size / 2, 336);

  // Big PVC stamp badge
  ctx.fillStyle = badge.soft;
  ctx.strokeStyle = badge.accent;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(170, 396, size - 340, 210, 36);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = badge.accent;
  ctx.font = '800 76px "Bricolage Grotesque", system-ui, sans-serif';
  ctx.fillText(badge.headline, size / 2, 496);

  ctx.fillStyle = '#0C3324';
  ctx.font = '700 34px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(badge.subline, size / 2, 558);

  // Optional candidate pick (privacy-first: only when opted in)
  let infoY = 690;
  if (showCandidate && candidate) {
    ctx.fillStyle = '#3B5C4E';
    ctx.font = '600 24px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('MY 2027 PULSE PICK', size / 2, infoY);
    ctx.fillStyle = '#0C3324';
    ctx.font = '800 40px "Bricolage Grotesque", system-ui, sans-serif';
    ctx.fillText(
      candidate.isUndecided
        ? 'Undecided / None'
        : `${candidate.name} (${candidate.partyAcronym})`,
      size / 2,
      infoY + 52,
    );
    infoY += 108;
  } else {
    ctx.fillStyle = '#3B5C4E';
    ctx.font = '600 28px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('Presidential pick kept private', size / 2, infoY + 12);
    infoY += 76;
  }

  // State & countdown pill row
  const metaParts: string[] = [];
  if (state) metaParts.push(`Repping ${state.name}`);
  metaParts.push(`${daysLeft} days to Jan 16, 2027`);
  ctx.fillStyle = '#008751';
  ctx.font = '700 30px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(metaParts.join('  •  '), size / 2, Math.min(infoY + 28, 845));

  // Disclaimer footer
  ctx.fillStyle = '#5C7A6D';
  ctx.font = '500 22px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(
    'Unofficial community fun poll — not affiliated with INEC',
    size / 2,
    928,
  );

  return canvas;
}

export function ShareBadgeCard({
  voteRecord,
  canEditToday,
  onEditVote,
}: ShareBadgeCardProps) {
  const countdown = useElectionCountdown();
  const [showCandidate, setShowCandidate] = useState(false);
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const badge = BADGE_COPY[voteRecord.pvcStatus];
  const candidate = CANDIDATE_MAP.get(voteRecord.candidateId);
  const state = voteRecord.stateCode ? STATE_MAP.get(voteRecord.stateCode) : null;

  const shareText = showCandidate && candidate
    ? `I checked in on NaijaPulse 2027 (${badge.headline}) and picked ${candidate.isUndecided ? 'Undecided' : `${candidate.name} (${candidate.partyAcronym})`}. ${countdown.days} days to Jan 16, 2027! Do you have your PVC?`
    : `I checked in on NaijaPulse 2027 (${badge.headline})! ${countdown.days} days to Jan 16, 2027. Do you have your PVC? Come check the live pulse!`;

  const currentUrl =
    typeof window !== 'undefined' ? window.location.origin : '';

  const shareUrl = (() => {
    if (!currentUrl) return '';
    const params = new URLSearchParams({ pvc: voteRecord.pvcStatus });
    if (voteRecord.stateCode) params.set('state', voteRecord.stateCode);
    if (showCandidate) params.set('pick', voteRecord.candidateId);
    return `${currentUrl}/s?${params.toString()}`;
  })();

  const handleDownload = useCallback(async () => {
    setDownloading(true);
    try {
      if (document.fonts?.ready) {
        await document.fonts.ready;
      }
      const canvas = drawBadgeCanvas(
        voteRecord,
        countdown.days,
        showCandidate,
      );
      canvas.toBlob((blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'naijapulse-2027-badge.png';
        link.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      }, 'image/png');
    } finally {
      setDownloading(false);
    }
  }, [countdown.days, showCandidate, voteRecord]);

  const handleCopyLink = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(shareUrl || currentUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }, [currentUrl, shareUrl]);

  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(`${shareText} ${shareUrl}`)}`;
  const xHref = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`;
  const snapchatHref = `https://www.snapchat.com/share?link=${encodeURIComponent(shareUrl)}`;

  return (
    <div
      id="share-badge"
      className="card-surface flex h-full flex-col justify-between rounded-2xl border border-[#0C3324]/10 bg-white p-4 sm:p-5"
    >
      {/* Compact badge preview */}
      <div
        className="relative flex w-full flex-col justify-between overflow-hidden rounded-xl border-2 p-3.5"
        style={{
          borderColor: badge.accent,
          backgroundColor: badge.soft,
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="font-display text-xs font-extrabold tracking-wide text-[#0C3324]">
            NAIJAPULSE 2027
          </span>
          <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-bold text-[#0C3324]">
            {countdown.days}d to Jan 16
          </span>
        </div>

        <div className="my-2.5">
          <p
            className="font-display text-2xl font-extrabold leading-none tracking-tight"
            style={{ color: badge.accent }}
          >
            {badge.headline}
          </p>
          <p className="mt-1 text-xs font-bold text-[#0C3324]">
            {badge.subline}
          </p>
          {showCandidate && candidate ? (
            <p className="mt-1.5 inline-flex rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold text-[#0C3324] shadow-xs">
              Pick: {candidate.isUndecided ? 'Undecided / None' : `${candidate.name} (${candidate.partyAcronym})`}
            </p>
          ) : (
            <p className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-[#426355]">
              <ShieldCheck weight="fill" className="h-3.5 w-3.5 text-[#008751]" />
              Candidate pick hidden on link card
            </p>
          )}
        </div>

        <div className="flex items-center justify-between text-[10px] font-semibold text-[#426355]">
          <span>{state ? `Repping ${state.name}` : 'Nigeria 2027 Pulse'}</span>
          <span>Live preview ready</span>
        </div>
      </div>

      {/* Share controls */}
      <div className="mt-3.5 flex flex-col gap-2.5">
        <label className="flex w-full cursor-pointer items-center gap-2 rounded-xl border border-[#0C3324]/12 bg-[#F8FAF8] px-3 py-2 text-xs font-semibold text-[#0C3324]">
          <input
            type="checkbox"
            checked={showCandidate}
            onChange={(event) => setShowCandidate(event.target.checked)}
            className="h-4 w-4 rounded accent-[#008751]"
          />
          <span>Show my candidate pick when sharing</span>
        </label>

        <button
          type="button"
          onClick={handleDownload}
          disabled={downloading}
          className="btn-stamp-primary inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#008751] px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#007043] whitespace-nowrap cursor-pointer"
        >
          <DownloadSimple weight="bold" className="h-4 w-4" />
          <span>{downloading ? 'Saving...' : 'Download PNG'}</span>
        </button>

        <div className="grid grid-cols-2 gap-2">
          <a
            href={whatsappHref}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#0C3324]/15 bg-white px-3 py-2 text-xs font-bold text-[#0C3324] transition-colors hover:border-[#008751]/45 hover:bg-[#ECFDF3] whitespace-nowrap"
          >
            <WhatsappLogo weight="fill" className="h-4 w-4 text-[#16A34A]" />
            <span>WhatsApp</span>
          </a>

          <a
            href={xHref}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#0C3324]/15 bg-white px-3 py-2 text-xs font-bold text-[#0C3324] transition-colors hover:border-[#008751]/45 hover:bg-[#ECFDF3] whitespace-nowrap"
          >
            <XLogo weight="bold" className="h-3.5 w-3.5" />
            <span>Post on X</span>
          </a>

          <a
            href={snapchatHref}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#0C3324]/15 bg-white px-3 py-2 text-xs font-bold text-[#0C3324] transition-colors hover:border-[#F59E0B]/60 hover:bg-[#FFFBEB] whitespace-nowrap"
          >
            <SnapchatLogo weight="fill" className="h-4 w-4 text-[#CA8A04]" />
            <span>Snapchat</span>
          </a>

          <button
            type="button"
            onClick={handleCopyLink}
            className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#0C3324]/15 bg-white px-3 py-2 text-xs font-bold text-[#0C3324] transition-colors hover:border-[#008751]/45 hover:bg-[#ECFDF3] whitespace-nowrap cursor-pointer"
          >
            {copied ? (
              <>
                <Check weight="bold" className="h-3.5 w-3.5 text-[#008751]" />
                <span>Copied!</span>
              </>
            ) : (
              <>
                <Copy weight="bold" className="h-3.5 w-3.5 text-[#426355]" />
                <span>Copy Link</span>
              </>
            )}
          </button>
        </div>

        <div className="mt-0.5 border-t border-[#0C3324]/8 pt-2.5 text-center">
          {canEditToday ? (
            <div className="flex flex-col items-center gap-1">
              <button
                type="button"
                onClick={onEditVote}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[#0C3324]/15 bg-[#F8FAF8] px-3 py-2 text-xs font-bold text-[#0C3324] transition-colors hover:border-[#008751]/45 hover:bg-[#ECFDF3] whitespace-nowrap"
              >
                <PencilSimple weight="bold" className="h-3.5 w-3.5 text-[#008751]" />
                <span>Change my vote</span>
              </button>
              <span className="text-[11px] font-medium text-[#547264]">
                PVC &amp; candidate · once per day
              </span>
            </div>
          ) : (
            <p className="text-[11px] font-medium text-[#547264]">
              Vote updated today · next change available tomorrow
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
