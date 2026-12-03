import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { getUser } from '@/lib/supabase/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import type { Template } from '@/lib/types';

/** Set or clear a letter's password. Hashed with bcrypt; only the server writes it. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, user } = await getUser();
  if (!user) return NextResponse.json({ ok: false }, { status: 401 });
  const { data } = await supabase.from('letters').select('id, templates(features)').eq('id', id).maybeSingle();
  const tpl = (data?.templates ?? null) as unknown as Pick<Template, 'features'> | null;
  if (!data) return NextResponse.json({ ok: false }, { status: 404 });
  let body: { password?: string | null };
  try { body = await req.json(); } catch { return NextResponse.json({ ok: false }, { status: 400 }); }
  const pw = body.password == null ? null : String(body.password);
  if (pw !== null && (pw.length < 4 || pw.length > 64)) return NextResponse.json({ ok: false }, { status: 400 });
  if (pw !== null && !tpl?.features.password) return NextResponse.json({ ok: false }, { status: 403 });
  const password_hash = pw === null ? null : await bcrypt.hash(pw, 10);
  const { error } = await supabaseAdmin().from('letters').update({ password_hash }).eq('id', id).eq('sender_id', user.id);
  return NextResponse.json({ ok: !error }, { status: error ? 500 : 200 });
}
