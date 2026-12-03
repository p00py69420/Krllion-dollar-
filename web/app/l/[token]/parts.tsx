'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Flower, Lang, Light, LetterView } from '@/lib/types';
import { letterText } from '@/lib/i18n';
import { LetterExperience } from '@/components/letter/LetterExperience';
import { FlowerBed } from '@/components/letter/Flowers';

export function GateShell({ children, light, slug, lang = 'mn', flower = 'steppe' }: { children: React.ReactNode; light: Light; slug: string; lang?: Lang; flower?: Flower }) {
  return (
    <div className={`hx hx-t-${slug} hx-${light}`} lang={lang}>
      <div className="hx-sky" aria-hidden="true"><div className={`hx-sky-base hx-sky-${light}`} /></div>
      <main className="hx-stage"><div className="hx-gate">{children}</div></main>
      <FlowerBed flower={flower} width={1200} className="hx-bed-wide" />
      <FlowerBed flower={flower} width={420} className="hx-bed-narrow" />
    </div>
  );
}

export function RecipientLetter({ view, token, storageKey }: { view: LetterView; token: string; storageKey: string }) {
  return (
    <main lang={view.lang}>
      <LetterExperience
        view={view}
        mode="live"
        storageKey={storageKey}
        onReply={async body => {
          const r = await fetch('/api/l/reply', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token, body }) });
          return r.ok;
        }}
      />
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
    <form
      onSubmit={async e => {
        e.preventDefault();
        if (!pw) return;
        setBusy(true);
        setErr('');
        const r = await fetch('/api/l/unlock', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token, password: pw }) });
        setBusy(false);
        if (r.ok) { router.refresh(); return; }
        setPw('');
        setErr(r.status === 429 ? T.tooMany : T.wrongPassword);
      }}
    >
      <label htmlFor="hx-pw">{T.enterPassword}</label>
      <input id="hx-pw" type="password" autoComplete="off" value={pw} onChange={e => setPw(e.target.value)} autoFocus />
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
      <div className="hx-cd" role="timer" aria-live="off">
        {v.map((x, i) => (<div key={i}><b>{now === null ? '–' : x}</b><span>{labels[i]}</span></div>))}
      </div>
    </>
  );
}
