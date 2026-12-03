import 'server-only';
import { createHmac, timingSafeEqual } from 'crypto';
import { cookies } from 'next/headers';
import bcrypt from 'bcryptjs';
import { serverKey } from './keys';

/* Admin is one password (bcrypt hash in ADMIN_PASSWORD_HASH) and a signed, httpOnly session cookie.
   No Supabase Auth, no accounts. */
const COOKIE = 'hairt_admin';
const DAYS = 7;
const secret = () => serverKey('admin-session');
const sign = (v: string) => createHmac('sha256', secret()).update('admin:' + v).digest('base64url');

export const adminConfigured = () => /^\$2[aby]\$\d\d\$.{53}$/.test(process.env.ADMIN_PASSWORD_HASH || '') && secret().length >= 32;

export async function checkPassword(pw: string) {
  const hash = process.env.ADMIN_PASSWORD_HASH;
  if (!hash || !pw) return false;
  try { return await bcrypt.compare(pw.slice(0, 200), hash); } catch { return false; }
}

export async function startSession() {
  const exp = String(Date.now() + DAYS * 864e5);
  (await cookies()).set(COOKIE, `${exp}.${sign(exp)}`, { httpOnly: true, secure: true, sameSite: 'strict', path: '/', maxAge: DAYS * 86400 });
}
export async function endSession() { (await cookies()).delete(COOKIE); }

export async function isAdmin() {
  if (!adminConfigured()) return false;
  const v = (await cookies()).get(COOKIE)?.value;
  if (!v) return false;
  const [exp, sig] = v.split('.');
  if (!exp || !sig || +exp < Date.now()) return false;
  const a = Buffer.from(sign(exp)), b = Buffer.from(sig);
  return a.length === b.length && timingSafeEqual(a, b);
}
