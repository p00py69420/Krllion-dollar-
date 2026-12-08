'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Lang } from '@/lib/types';
import { t } from '@/lib/i18n';
import { api, rememberOrder } from '@/lib/client';

export function FindForm({ lang }: { lang: Lang }) {
  const d = t(lang);
  const router = useRouter();
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  return (
    <form className="mt-6 grid gap-4" onSubmit={async e => {
      e.preventDefault();
      if (!/^[0-9]{8}$/.test(phone)) { setErr(d.phoneBad); return; }
      setBusy(true); setErr('');
      const r = await api<{ secret: string; code: string }>('/api/find', { method: 'POST', json: { phone, code } });
      setBusy(false);
      if (r.ok) { rememberOrder(r.data.secret, r.data.code); router.push(`/o/${r.data.secret}`); return; }
      setErr(r.status === 429 ? d.tooMany : r.status === 0 ? d.network : d.notFound);
    }}>
      <div><label className="label" htmlFor="fp">{d.phone}</label><input id="fp" className="field" inputMode="numeric" autoComplete="tel-national" value={phone} onChange={e => setPhone(e.target.value.replace(/\D/g, '').slice(0, 8))} /></div>
      <div><label className="label" htmlFor="fc">{d.orderCode}</label><input id="fc" className="field uppercase tracking-wider" autoCapitalize="characters" autoComplete="off" placeholder="482913" value={code} maxLength={10} aria-describedby="fch" onChange={e => setCode(e.target.value.toUpperCase())} /><p id="fch" className="mt-1 text-caption text-muted">{d.findCodeHint}</p></div>
      {err && <p className="text-small text-error" role="alert">{err}</p>}
      <button type="submit" className="btn-primary" disabled={busy}>{busy ? d.sending : d.find}</button>
    </form>
  );
}
