'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Lang } from '@/lib/types';
import { t } from '@/lib/i18n';
import { api, rememberDraft } from '@/lib/client';

/** No account: a draft and its secret edit key are created at once; the key stays in this browser. */
export function Start({ slug, lang }: { slug: string; lang: Lang }) {
  const d = t(lang);
  const router = useRouter();
  const [busy, setBusy] = useState<'' | 'example' | 'blank'>('');
  const [err, setErr] = useState('');
  const go = async (mode: 'example' | 'blank') => {
    setBusy(mode); setErr('');
    const r = await api<{ id: string; key: string; slug: string }>('/api/drafts', { method: 'POST', json: { template: slug, mode, lang } });
    if (!r.ok) { setBusy(''); setErr(r.status === 0 ? d.network : r.status === 429 ? d.tooMany : d.errBody); return; }
    rememberDraft({ id: r.data.id, key: r.data.key, slug: r.data.slug });
    router.push(`/create/${r.data.id}`);
  };
  return (
    <div className="mt-6 grid gap-3">
      <button type="button" className="btn-primary w-full" disabled={!!busy} onClick={() => go('example')}>{busy === 'example' ? d.starting : d.startExample}</button>
      <button type="button" className="btn-secondary w-full" disabled={!!busy} onClick={() => go('blank')}>{busy === 'blank' ? d.starting : d.startBlank}</button>
      <p className="text-caption text-muted text-center">{d.startHint}</p>
      {err && <p className="text-small text-error" role="alert">{err}</p>}
    </div>
  );
}
