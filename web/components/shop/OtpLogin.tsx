'use client';
import { useState } from 'react';
import type { Lang } from '@/lib/types';
import { t } from '@/lib/i18n';
import { supabaseBrowser } from '@/lib/supabase/client';

/** Email one-time code sign-in. Calls onDone once a session exists. */
export function OtpLogin({ lang, next = '/letters', onDone }: { lang: Lang; next?: string; onDone?: () => void }) {
  const d = t(lang);
  const sb = supabaseBrowser();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setErr('');
    const { error } = await sb.auth.signInWithOtp({
      email: email.trim(),
      options: { shouldCreateUser: true, emailRedirectTo: `${location.origin}/auth/callback?next=${encodeURIComponent(next)}` }
    });
    setBusy(false);
    if (error) setErr(d.emailError); else setSent(true);
  };
  const verify = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setErr('');
    const { error } = await sb.auth.verifyOtp({ email: email.trim(), token: code.trim(), type: 'email' });
    setBusy(false);
    if (error) { setErr(d.wrongCode); return; }
    if (onDone) onDone(); else location.assign(next);
  };

  return !sent ? (
    <form onSubmit={send} className="flex flex-col gap-4">
      <div>
        <label htmlFor="otp-email" className="label">{d.email}</label>
        <input id="otp-email" type="email" required autoComplete="email" inputMode="email" className="field" value={email} onChange={e => setEmail(e.target.value)} />
      </div>
      <button type="submit" className="btn-primary" disabled={busy || !email.includes('@')}>{d.sendCode}</button>
      {err && <p className="text-small text-error" role="alert">{err}</p>}
    </form>
  ) : (
    <form onSubmit={verify} className="flex flex-col gap-4">
      <p className="text-small text-body">{d.codeSent(email)}</p>
      <div>
        <label htmlFor="otp-code" className="label">{d.code}</label>
        <input id="otp-code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]*" maxLength={10} className="field tracking-[0.3em] text-center text-display-sm" value={code} onChange={e => setCode(e.target.value.replace(/\D/g, ''))} autoFocus />
      </div>
      <button type="submit" className="btn-primary" disabled={busy || code.length < 6}>{d.verify}</button>
      {err && <p className="text-small text-error" role="alert">{err}</p>}
      <button type="button" className="btn-text self-start text-small" onClick={() => { setSent(false); setCode(''); }}>{d.sendCode}</button>
    </form>
  );
}
