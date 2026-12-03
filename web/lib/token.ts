import 'server-only';
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'crypto';

/** 32 random bytes, base64url. This is what goes in the QR code. */
export const newToken = () => randomBytes(32).toString('base64url');
/** Only this hash is stored. */
export const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');
export const looksLikeToken = (t: string) => /^[A-Za-z0-9_-]{43}$/.test(t);

const secret = () => process.env.LINK_COOKIE_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || '';

/** Cookie value proving the right password was given for this link. */
export const grantFor = (tokenHash: string) => createHmac('sha256', secret()).update('grant:' + tokenHash).digest('base64url');
export const grantCookieName = (tokenHash: string) => 'hg_' + tokenHash.slice(0, 16);
export function grantValid(tokenHash: string, value: string | undefined) {
  if (!value) return false;
  const a = Buffer.from(grantFor(tokenHash)), b = Buffer.from(value);
  return a.length === b.length && timingSafeEqual(a, b);
}

export const siteUrl = () => (process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? 'https://' + process.env.VERCEL_PROJECT_PRODUCTION_URL : 'http://localhost:3000')).replace(/\/$/, '');
export const letterUrl = (token: string) => `${siteUrl()}/l/${token}`;
