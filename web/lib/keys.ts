import 'server-only';
import { createHmac } from 'crypto';

/** Server-only keys. A dedicated env var wins; otherwise a key is derived (HMAC, per purpose) from the
    Supabase secret key, which already lives only on the server. Rotating that key changes derived keys:
    set LETTER_TOKEN_KEY explicitly before ever rotating it, or existing order pages lose their QR link. */
export function serverKey(purpose: 'letter-token' | 'admin-session' | 'link-cookie') {
  const own = { 'letter-token': process.env.LETTER_TOKEN_KEY, 'admin-session': process.env.ADMIN_SESSION_SECRET, 'link-cookie': process.env.LINK_COOKIE_SECRET }[purpose];
  if (own && own.length >= 32) return own;
  const root = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!root) throw new Error('No server key available');
  return createHmac('sha256', root).update('hairt:' + purpose).digest('base64url');
}
