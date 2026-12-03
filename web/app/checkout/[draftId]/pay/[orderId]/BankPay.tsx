'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Lang } from '@/lib/types';
import { t } from '@/lib/i18n';
import { supabaseBrowser } from '@/lib/supabase/client';
import { resizePhoto } from '@/lib/media';

export function CopyRow({ label, value, display, lang, big }: { label: string; value: string; display?: string; lang: Lang; big?: boolean }) {
  const d = t(lang);
  const [ok, setOk] = useState(false);
  return (
    <div className="flex items-center justify-between gap-3 border-b border-hairline-soft py-3 last:border-0">
      <div className="min-w-0">
        <p className="text-caption text-muted">{label}</p>
        <p className={`${big ? 'text-display-sm font-semibold' : 'text-body font-medium'} break-all tabular-nums`}>{display ?? value}</p>
      </div>
      <button type="button" className="btn-secondary h-11 shrink-0 px-4 text-small"
        onClick={async () => { try { await navigator.clipboard.writeText(value); setOk(true); setTimeout(() => setOk(false), 1500); } catch { /* select manually */ } }}>
        {ok ? d.copied : d.copy}
      </button>
    </div>
  );
}

/** "I've paid": optional screenshot (private folder of the sender), then the server marks the order as claimed. */
export function ClaimForm({ lang, userId, orderId, claim }: { lang: Lang; userId: string; orderId: string; claim: (path: string | null) => Promise<boolean> }) {
  const d = t(lang);
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  return (
    <form className="mt-6 flex flex-col gap-4" onSubmit={async e => {
      e.preventDefault();
      setBusy(true); setErr('');
      let path: string | null = null;
      if (file) {
        try {
          const blob = await resizePhoto(file, 1600, 0.8);
          path = `${userId}/payments/${orderId}-${crypto.randomUUID()}.jpg`;
          const { error } = await supabaseBrowser().storage.from('media').upload(path, blob, { contentType: 'image/jpeg' });
          if (error) path = null;
        } catch { path = null; }
      }
      const ok = await claim(path);
      setBusy(false);
      if (ok) router.refresh(); else setErr(d.saveFailed);
    }}>
      <div>
        <label htmlFor="shot" className="label">{d.screenshot}</label>
        <input id="shot" type="file" accept="image/*" className="block w-full text-small file:mr-3 file:h-11 file:rounded-btn file:border file:border-ink file:bg-canvas file:px-4 file:font-medium"
          onChange={e => setFile(e.target.files?.[0] ?? null)} />
      </div>
      <button type="submit" className="btn-primary" disabled={busy}>{busy ? d.sending : d.iPaid}</button>
      {err && <p className="text-small text-error" role="alert">{err}</p>}
    </form>
  );
}

export function Messenger({ url, code, lang }: { url: string | null; code: string; lang: Lang }) {
  const d = t(lang);
  if (!url) return null;
  return (
    <div className="mt-6 rounded-card bg-surface-soft p-4">
      <CopyRow label={d.orderCode} value={code} lang={lang} />
      <a href={url} target="_blank" rel="noopener noreferrer" className="btn-secondary mt-3 w-full">{d.messenger}</a>
    </div>
  );
}

