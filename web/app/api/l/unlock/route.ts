import { NextResponse } from 'next/server';
import { createHash } from 'crypto';
import bcrypt from 'bcryptjs';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { grantCookieName, grantFor, hashToken, looksLikeToken } from '@/lib/token';
import { clientIp } from '@/lib/request';

export const dynamic = 'force-dynamic';
const MAX_TRIES = 5, WINDOW_MIN = 15;
const no = (status = 401) => NextResponse.json({ ok: false }, { status, headers: { 'Cache-Control': 'no-store' } });

/** Check a letter's password. 5 tries per 15 minutes per link + IP. */
export async function POST(req: Request) {
  let body: { token?: string; password?: string };
  try { body = await req.json(); } catch { return no(400); }
  const token = String(body.token || ''), password = String(body.password || '').slice(0, 200);
  if (!looksLikeToken(token) || !password) return no();

  const db = supabaseAdmin();
  const tokenHash = hashToken(token);
  const key = createHash('sha256').update(tokenHash + '|' + (await clientIp())).digest('hex');
  const since = new Date(Date.now() - WINDOW_MIN * 60e3).toISOString();
  const { count } = await db.from('unlock_attempts').select('id', { count: 'exact', head: true }).eq('key', key).gte('created_at', since);
  if ((count ?? 0) >= MAX_TRIES) return no(429);

  const { data: letter } = await db.from('letters').select('id, password_hash').eq('token_hash', tokenHash).eq('status', 'paid').maybeSingle();
  const ok = !!letter?.password_hash && (await bcrypt.compare(password, letter.password_hash));
  if (!ok) {
    await db.from('unlock_attempts').insert({ key });
    return no();
  }
  const res = NextResponse.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } });
  res.cookies.set(grantCookieName(tokenHash), grantFor(tokenHash), { httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 });
  return res;
}
