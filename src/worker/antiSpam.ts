import { isValidCandidateId } from '../shared/candidates';
import { isValidStateCode } from '../shared/states';
import { isValidPvcStatus, type PvcStatus } from '../shared/types';

export const VOTE_COOKIE_NAME = 'naijapulse_voted';
export const VOTE_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365; // 1 year

const textEncoder = new TextEncoder();
const DAY_BUCKET_RE = /^\d{4}-\d{2}-\d{2}$/;

export interface ParsedVoteToken {
  version: 'v1' | 'v2';
  voteId: string | null;
  revision: number;
  pvcStatus: PvcStatus;
  candidateId: string;
  stateCode: string | null;
  lastEditDay: string | null;
  timestamp: number;
}

export interface SignVoteTokenV2Input {
  voteId: string;
  revision: number;
  pvcStatus: PvcStatus;
  candidateId: string;
  stateCode: string | null;
  lastEditDay: string | null;
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]!);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(input: string): Uint8Array | null {
  if (!/^[A-Za-z0-9_-]+$/.test(input)) {
    return null;
  }
  const padded = input
    .replace(/-/g, '+')
    .replace(/_/g, '/')
    .padEnd(Math.ceil(input.length / 4) * 4, '=');
  try {
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

async function importHmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'raw',
    textEncoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify'],
  );
}

export function generateVoteId(): string {
  const idBytes = new Uint8Array(12);
  crypto.getRandomValues(idBytes);
  return toBase64Url(idBytes);
}

export async function signVoteToken(
  pvcStatus: string,
  candidateId: string,
  secret: string,
): Promise<string> {
  const nonceBytes = new Uint8Array(12);
  crypto.getRandomValues(nonceBytes);
  const nonce = toBase64Url(nonceBytes);
  const timestamp = Math.floor(Date.now() / 1000);
  const payload = `v1.${pvcStatus}.${candidateId}.${timestamp}.${nonce}`;

  const key = await importHmacKey(secret);
  const signatureBuffer = await crypto.subtle.sign(
    'HMAC',
    key,
    textEncoder.encode(payload),
  );
  const signature = toBase64Url(new Uint8Array(signatureBuffer));
  return `${payload}.${signature}`;
}

export async function signVoteTokenV2(
  input: SignVoteTokenV2Input,
  secret: string,
): Promise<string> {
  const timestamp = Math.floor(Date.now() / 1000);
  const statePart = input.stateCode ?? '_';
  const editDayPart = input.lastEditDay ?? '_';
  const payload = `v2.${input.voteId}.${input.revision}.${input.pvcStatus}.${input.candidateId}.${statePart}.${editDayPart}.${timestamp}`;

  const key = await importHmacKey(secret);
  const signatureBuffer = await crypto.subtle.sign(
    'HMAC',
    key,
    textEncoder.encode(payload),
  );
  const signature = toBase64Url(new Uint8Array(signatureBuffer));
  return `${payload}.${signature}`;
}

export async function verifyAndParseVoteToken(
  token: string | undefined | null,
  secret: string,
): Promise<ParsedVoteToken | null> {
  if (!token || typeof token !== 'string') {
    return null;
  }
  const lastDot = token.lastIndexOf('.');
  if (lastDot <= 0) {
    return null;
  }
  const payload = token.slice(0, lastDot);
  const sigPart = token.slice(lastDot + 1);
  if (!payload.startsWith('v1.') && !payload.startsWith('v2.')) {
    return null;
  }

  const sigBytes = fromBase64Url(sigPart);
  if (!sigBytes || sigBytes.length !== 32) {
    return null;
  }

  let valid = false;
  try {
    const key = await importHmacKey(secret);
    valid = await crypto.subtle.verify(
      'HMAC',
      key,
      sigBytes,
      textEncoder.encode(payload),
    );
  } catch {
    return null;
  }

  if (!valid) {
    return null;
  }

  const parts = payload.split('.');
  if (parts[0] === 'v1') {
    // v1.<pvcStatus>.<candidateId>.<timestamp>.<nonce>
    if (parts.length !== 5) return null;
    const [, pvcStatus, candidateId, tsRaw] = parts;
    if (!isValidPvcStatus(pvcStatus) || !isValidCandidateId(candidateId)) {
      return null;
    }
    const timestamp = Number.parseInt(tsRaw ?? '', 10);
    if (!Number.isFinite(timestamp) || timestamp <= 0) return null;
    return {
      version: 'v1',
      voteId: null,
      revision: 1,
      pvcStatus,
      candidateId,
      stateCode: null,
      lastEditDay: null,
      timestamp,
    };
  }

  if (parts[0] === 'v2') {
    // v2.<voteId>.<revision>.<pvcStatus>.<candidateId>.<stateCode|_>.<lastEditDay|_>.<timestamp>
    if (parts.length !== 8) return null;
    const [
      ,
      voteId,
      revRaw,
      pvcStatus,
      candidateId,
      stateRaw,
      editDayRaw,
      tsRaw,
    ] = parts;

    if (!voteId || !/^[A-Za-z0-9_-]+$/.test(voteId)) return null;
    const revision = Number.parseInt(revRaw ?? '', 10);
    if (!Number.isInteger(revision) || revision < 1) return null;
    if (!isValidPvcStatus(pvcStatus) || !isValidCandidateId(candidateId)) {
      return null;
    }

    let stateCode: string | null = null;
    if (stateRaw !== '_') {
      if (!isValidStateCode(stateRaw)) return null;
      stateCode = stateRaw;
    }

    let lastEditDay: string | null = null;
    if (editDayRaw !== '_') {
      if (!editDayRaw || !DAY_BUCKET_RE.test(editDayRaw)) return null;
      lastEditDay = editDayRaw;
    }

    const timestamp = Number.parseInt(tsRaw ?? '', 10);
    if (!Number.isFinite(timestamp) || timestamp <= 0) return null;

    return {
      version: 'v2',
      voteId,
      revision,
      pvcStatus,
      candidateId,
      stateCode,
      lastEditDay,
      timestamp,
    };
  }

  return null;
}

export async function verifyVoteToken(
  token: string | undefined | null,
  secret: string,
): Promise<boolean> {
  return (await verifyAndParseVoteToken(token, secret)) !== null;
}

export async function hashIpForDay(
  ip: string,
  dayBucket: string,
  secret: string,
): Promise<string> {
  const data = textEncoder.encode(`${secret}:${dayBucket}:${ip}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  const bytes = new Uint8Array(digest);
  let hex = '';
  for (let i = 0; i < bytes.length; i += 1) {
    hex += bytes[i]!.toString(16).padStart(2, '0');
  }
  return hex;
}

export function getUtcDayBucket(date: Date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

export const ALLOWED_PROXY_HOST_RE = /^[a-z0-9-]+\.(mkzay\.me|vercel\.app)$/i;

export function isTrustedProxyHost(host: string | undefined | null): host is string {
  if (!host) return false;
  return ALLOWED_PROXY_HOST_RE.test(host.trim().toLowerCase());
}

export function getClientIp(request: Request): string {
  const vercelId = request.headers.get('x-vercel-id')?.trim();
  const forwardedHost = request.headers
    .get('x-forwarded-host')
    ?.split(',')[0]
    ?.trim();

  if (vercelId && isTrustedProxyHost(forwardedHost)) {
    const vercelIp = request.headers
      .get('x-vercel-forwarded-for')
      ?.split(',')[0]
      ?.trim();
    if (vercelIp) {
      return vercelIp;
    }
    const xff = request.headers.get('X-Forwarded-For')?.split(',')[0]?.trim();
    if (xff) {
      return xff;
    }
  }

  const cfIp = request.headers.get('CF-Connecting-IP')?.trim();
  if (cfIp) {
    return cfIp;
  }
  const xff = request.headers.get('X-Forwarded-For');
  if (xff) {
    const first = xff.split(',')[0]?.trim();
    if (first) {
      return first;
    }
  }
  return 'local-dev';
}

export function buildVoteCookieHeader(token: string, requestUrl: string): string {
  const isHttps = requestUrl.startsWith('https://');
  const secureFlag = isHttps ? '; Secure' : '';
  return `${VOTE_COOKIE_NAME}=${token}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${VOTE_COOKIE_MAX_AGE_SECONDS}${secureFlag}`;
}
