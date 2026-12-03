'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Flower, Lang, Light, LetterView, Table } from '@/lib/types';
import { letterText } from '@/lib/i18n';
import { Letter, Bouquet } from '@/components/letter/Letter';
import { FLOWER_IMAGES, TABLE_IMAGES } from '@/lib/assets';

/** The same table and flowers around a small card: used for the password, countdown and invalid-link pages. */
export function GateShell({ children, flower, table, light, lang = 'mn' }: { children: React.ReactNode; flower: Flower; table: Table; light: Light; lang?: Lang }) {
  return (
    <main className={`hl hl-${light} hl-tb-${table} is-ready`} lang={lang}>
      <div className="hl-table" style={{ backgroundImage: `url(${TABLE_IMAGES[table]})` }} aria-hidden="true" />
      <div className="hl-light" aria-hidden="true" />
      <Bouquet images={FLOWER_IMAGES[flower]} extra={FLOWER_IMAGES.lavender} className="hl-bq hl-bq-a" seed={1} />
      <Bouquet images={FLOWER_IMAGES[flower]} extra={FLOWER_IMAGES.lavender} className="hl-bq hl-bq-b" seed={2} />
      <div className="hl-stage"><div className="hl-gate">{children}</div></div>
    </main>
  );
}

export function RecipientLetter({ view, token, storageKey }: { view: LetterView; token: string; storageKey: string }) {
  return (
    <main>
      <Letter view={view} mode="live" storageKey={storageKey}
        onReply={async body => {
          try {
            const r = await fetch('/api/l/reply', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token, body }) });
            return r.ok;
          } catch { return false; }
        }} />
    </main>
  );
}

export function PasswordGate({ token, lang }: { token: string; lang: Lang }) {
  const T = letterText[lang];
  const router = useRouter();
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <form onSubmit={async e => {
      e.preventDefault();
      if (!pw) return;
      setBusy(true); setErr('');
      let status = 0;
      try { status = (await fetch('/api/l/unlock', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token, password: pw }) })).status; } catch { /* offline */ }
      setBusy(false);
      if (status === 200) { router.refresh(); return; }
      setPw('');
      setErr(status === 429 ? T.tooMany : T.wrongPassword);
    }}>
      <label htmlFor="hl-pw">{T.enterPassword}</label>
      <input id="hl-pw" type="password" autoComplete="off" value={pw} onChange={e => setPw(e.target.value)} autoFocus />
      <button type="submit" disabled={busy || !pw}>{busy ? T.opening : T.open}</button>
      <p className="err" role="alert">{err}</p>
    </form>
  );
}

export function Countdown({ at, lang }: { at: string; lang: Lang }) {
  const T = letterText[lang];
  const router = useRouter();
  const target = new Date(at).getTime();
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const iv = setInterval(() => {
      const n = Date.now();
      setNow(n);
      if (n >= target) { clearInterval(iv); router.refresh(); }
    }, 1000);
    return () => clearInterval(iv);
  }, [target, router]);
  const ms = Math.max(0, target - (now ?? target));
  const v = [Math.floor(ms / 864e5), Math.floor(ms / 36e5) % 24, Math.floor(ms / 6e4) % 60, Math.floor(ms / 1e3) % 60];
  const labels = [T.days, T.hours, T.minutes, T.seconds];
  return (
    <>
      <h1>{T.opensIn}</h1>
      <div className="hl-cd" role="timer" aria-live="off">
        {v.map((x, i) => (<div key={i}><b>{now === null ? '–' : x}</b><span>{labels[i]}</span></div>))}
      </div>
    </>
  );
}
