import 'server-only';
import { serverKey } from './keys';
import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, timingSafeEqual } from 'crypto';

/** 32 random bytes, base64url: letter links, order links and draft edit keys. */
export const newToken = () => randomBytes(32).toString('base64url');
/** Only this hash is stored. */
export const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');
export const looksLikeToken = (t: string) => /^[A-Za-z0-9_-]{43}$/.test(t);

const cookieSecret = () => serverKey('link-cookie');
/** Cookie value proving the right letter password was given for this link. It includes the current password's
    hash, so changing the password signs everyone out of the letter at once. */
export const grantFor = (tokenHash: string, passwordHash: string) => createHmac('sha256', cookieSecret()).update('grant:' + tokenHash + ':' + passwordHash).digest('base64url');
export const grantCookieName = (tokenHash: string) => 'hg_' + tokenHash.slice(0, 16);
export function grantValid(tokenHash: string, passwordHash: string, value: string | undefined) {
  if (!value) return false;
  const a = Buffer.from(grantFor(tokenHash, passwordHash)), b = Buffer.from(value);
  return a.length === b.length && timingSafeEqual(a, b);
}

/* The order page must be able to show the letter link again, so it's kept encrypted (AES-256-GCM, key in env).
   Lookups still use only the SHA-256 hash. A database leak alone reveals no links. */
const encKey = () => createHash('sha256').update('letter-token:' + serverKey('letter-token')).digest();
export function encryptToken(token: string) {
  const iv = randomBytes(12);
  const c = createCipheriv('aes-256-gcm', encKey(), iv);
  const ct = Buffer.concat([c.update(token, 'utf8'), c.final()]);
  return [iv, c.getAuthTag(), ct].map(b => b.toString('base64url')).join('.');
}
export function decryptToken(enc: string | null): string | null {
  if (!enc) return null;
  try {
    const [iv, tag, ct] = enc.split('.').map(s => Buffer.from(s, 'base64url'));
    const d = createDecipheriv('aes-256-gcm', encKey(), iv);
    d.setAuthTag(tag);
    return Buffer.concat([d.update(ct), d.final()]).toString('utf8');
  } catch { return null; }
}

export const siteUrl = () => (process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? 'https://' + process.env.VERCEL_PROJECT_PRODUCTION_URL : 'http://localhost:3000')).replace(/\/$/, '');
export const letterUrl = (token: string) => `${siteUrl()}/l/${token}`;
