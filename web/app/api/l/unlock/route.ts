import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { grantCookieName, grantFor } from '@/lib/token';
import { clientIp, rateLimit } from '@/lib/server';
import { letterByToken } from '@/lib/letter';
import { fail } from '@/lib/http';
import { parseBody, Unlock } from '@/lib/validation';

export const dynamic = 'force-dynamic';

/** Check a letter's password. 5 tries per 15 minutes per link + IP. */
export async function POST(req: Request) {
  const b = await parseBody(req, Unlock);
  if (!b) return fail('wrong', 401);
  const { token, password } = b;
  const L = await letterByToken(token);
  if (!L) return fail('wrong', 401);
  // 5 tries per 15 minutes per address, and 20 per hour per letter from all addresses together.
  const [rl, letter] = await Promise.all([rateLimit('unlock', L.tokenHash + '|' + (await clientIp()), 5, 15), rateLimit('unlock-letter', L.tokenHash, 20, 60)]);
  if (!rl.ok || !letter.ok) return fail('rate', 429);
  const good = !!L.draft.password_hash && L.tpl.features.password && (await bcrypt.compare(password, L.draft.password_hash));
  if (!good) { await Promise.all([rl.fail(), letter.fail()]); return fail('wrong', 401); }
  const res = NextResponse.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } });
  res.cookies.set(grantCookieName(L.tokenHash), grantFor(L.tokenHash, L.draft.password_hash!), { httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 });
  return res;
}
