'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useClientValue } from '@/lib/hooks';
import { useRouter } from 'next/navigation';
import type { DraftContent, Lang, LetterView, Template } from '@/lib/types';
import { t } from '@/lib/i18n';
import { clampToTemplate } from '@/lib/content';
import { api, draftKey, rememberOrder } from '@/lib/client';
import { Letter } from '@/components/letter/Letter';
import { Messenger } from '@/components/shop/Messenger';
import { Checkout } from '../Editor';
import { defaultNames } from '@/lib/keepsake-shared';

type Data = { draft: { template_id: string; content: DraftContent; voicePath: string | null }; templates: Template[]; urls: Record<string, string> };

/** Exactly what the recipient will see, with a "Preview" ribbon, then "Get my letter". */
export function Preview({ id, lang, messenger }: { id: string; lang: Lang; messenger: string | null }) {
  const d = t(lang);
  const router = useRouter();
  const key = useClientValue<string | null | undefined>(() => draftKey(id), undefined);
  const [data, setData] = useState<Data | null>(null);
  const [err, setErr] = useState('');
  const [form, setForm] = useState(false);
  useEffect(() => {
    if (!key) return;
    api<Data>(`/api/drafts/${id}`, { editKey: key, cache: 'no-store' }).then(r => (r.ok ? setData(r.data) : setErr(r.status === 404 ? d.draftMissing : r.status === 0 ? d.network : d.errBody)));
  }, [id, key, d]);

  if (key === null || err) {
    return <div className="mx-auto max-w-[560px] px-6 py-16"><h1 className="text-display-lg font-semibold">{err || d.draftMissing}</h1><p className="mt-2 text-muted">{d.draftMissingBody}</p><Link href="/" className="btn-primary mt-6">{d.backToShop}</Link></div>;
  }
  const tpl = data?.templates.find(x => x.id === data.draft.template_id);
  if (!data || !tpl || !key) return <div className="hl hl-day is-ready"><p className="hl-loading" role="status">…</p></div>;

  const c = clampToTemplate(data.draft.content, tpl);
  const view: LetterView = {
    lang: c.lang, slug: tpl.slug, features: tpl.features, recipient: c.recipient, signature: c.signature, body: c.body,
    flower: c.flower, table: c.table, light: c.light, paper: c.paper,
    moments: c.moments.map(({ photo, ...m }) => ({ ...m, photoUrl: photo ? data.urls[photo.path] ?? null : null, photo_x: photo?.x ?? 50, photo_y: photo?.y ?? 50, photo_zoom: photo?.zoom ?? 1 })),
    openWhen: c.openWhen.filter(o => o.title || o.body), voiceUrl: tpl.features.voice && data.draft.voicePath ? data.urls[data.draft.voicePath] ?? null : null, replied: false
  };
  return (
    <main>
      <Letter view={view} mode="preview" />
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-hairline bg-canvas">
        <div className="mx-auto max-w-[720px] px-4 py-3 flex gap-3">
          <Link href={`/create/${id}`} className="btn-secondary flex-1">{d.backToEditor}</Link>
          <button type="button" className="btn-primary flex-1" onClick={() => setForm(true)}>{d.getLetter}</button>
        </div>
      </div>
      {form && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50" onClick={e => { if (e.target === e.currentTarget) setForm(false); }}>
          <div className="w-full max-w-[520px] max-h-[92dvh] overflow-auto bg-canvas rounded-t-panel sm:rounded-panel p-4">
            <button type="button" className="btn-text ml-auto block" onClick={() => setForm(false)}>{d.back}</button>
            <Checkout d={d} id={id} editKey={key} lang={lang} tpl={tpl} names={defaultNames(c.signature, c.recipient)} flush={async () => true} onDone={(secret, code) => { rememberOrder(secret, code); router.push(`/o/${secret}`); }} />
          </div>
        </div>
      )}
      <div className="fixed left-4 bottom-20 z-40"><Messenger url={messenger} label={d.messenger} inline /></div>
    </main>
  );
}
