import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

/** Magic-link fallback: the email link lands here and exchanges its code for a session. */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get('code');
  const raw = url.searchParams.get('next') || '/letters';
  const next = raw.startsWith('/') && !raw.startsWith('//') ? raw : '/letters';
  if (code) {
    const supabase = await createClient();
    await supabase.auth.exchangeCodeForSession(code);
  }
  return NextResponse.redirect(new URL(next, url.origin));
}
