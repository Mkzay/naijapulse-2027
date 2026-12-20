export const VOTE_COOKIE_NAME = 'naijapulse_voted';
export const VOTE_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365; // 1 year

const textEncoder = new TextEncoder();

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

export async function verifyVoteToken(
  token: string | undefined | null,
  secret: string,
): Promise<boolean> {
  if (!token || typeof token !== 'string') {
    return false;
  }
  const lastDot = token.lastIndexOf('.');
  if (lastDot <= 0) {
    return false;
  }
  const payload = token.slice(0, lastDot);
  const sigPart = token.slice(lastDot + 1);
  if (!payload.startsWith('v1.')) {
    return false;
  }

  const sigBytes = fromBase64Url(sigPart);
  if (!sigBytes || sigBytes.length !== 32) {
    return false;
  }

  try {
    const key = await importHmacKey(secret);
    return await crypto.subtle.verify(
      'HMAC',
      key,
      sigBytes,
      textEncoder.encode(payload),
    );
  } catch {
    return false;
  }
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

export function getClientIp(request: Request): string {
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
