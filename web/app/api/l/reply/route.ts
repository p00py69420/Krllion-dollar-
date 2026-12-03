import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { grantCookieName, grantValid, hashToken, looksLikeToken } from '@/lib/token';
import type { Template } from '@/lib/types';

export const dynamic = 'force-dynamic';

/** Heirloom only: the recipient may send one reply. */
export async function POST(req: Request) {
  let b: { token?: string; body?: string };
  try { b = await req.json(); } catch { return NextResponse.json({ ok: false }, { status: 400 }); }
  const token = String(b.token || ''), text = String(b.body || '').trim().slice(0, 1000);
  if (!looksLikeToken(token) || !text) return NextResponse.json({ ok: false }, { status: 400 });
  const db = supabaseAdmin();
  const tokenHash = hashToken(token);
  const { data } = await db.from('letters').select('id, password_hash, unlock_at, templates(features)').eq('token_hash', tokenHash).eq('status', 'paid').maybeSingle();
  const tpl = (data?.templates ?? null) as unknown as Pick<Template, 'features'> | null;
  if (!data || !tpl?.features.reply) return NextResponse.json({ ok: false }, { status: 404 });
  if (data.unlock_at && new Date(data.unlock_at).getTime() > Date.now()) return NextResponse.json({ ok: false }, { status: 403 });
  if (data.password_hash && !grantValid(tokenHash, (await cookies()).get(grantCookieName(tokenHash))?.value)) return NextResponse.json({ ok: false }, { status: 403 });
  const { error } = await db.from('replies').insert({ letter_id: data.id, body: text });
  if (error) return NextResponse.json({ ok: false }, { status: 409 }); // already replied
  return NextResponse.json({ ok: true });
}
