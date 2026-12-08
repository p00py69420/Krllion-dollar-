'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useClientValue } from '@/lib/hooks';
import { useRouter } from 'next/navigation';
import type { Lang, LetterView } from '@/lib/types';
import { t } from '@/lib/i18n';
import { clampContent, withDefaults } from '@/lib/content';
import { featuresOf } from '@/lib/product';
import { musicView } from '@/lib/music-view';
import { api, draftKey, rememberOrder } from '@/lib/client';
import { Letter } from '@/components/letter/Letter';
import { Messenger } from '@/components/shop/Messenger';
import { Checkout } from '../Editor';
import type { Loaded } from '../editor-types';


/** Exactly what the recipient will see, with a "Preview" ribbon, then "Get my letter". */
export function Preview({ id, lang, messenger }: { id: string; lang: Lang; messenger: string | null }) {
  const d = t(lang);
  const router = useRouter();
  const key = useClientValue<string | null | undefined>(() => draftKey(id), undefined);
  const [data, setData] = useState<Loaded | null>(null);
  const [err, setErr] = useState('');
  const [form, setForm] = useState(false);
  useEffect(() => {
    if (!key) return;
    api<Loaded>(`/api/drafts/${id}`, { editKey: key, cache: 'no-store' }).then(r => (r.ok ? setData(r.data) : setErr(r.status === 404 ? d.draftMissing : r.status === 0 ? d.network : d.errBody)));
  }, [id, key, d]);

  if (key === null || err) {
    return <div className="mx-auto max-w-[560px] px-6 py-16"><h1 className="text-display-lg font-semibold">{err || d.draftMissing}</h1><p className="mt-2 text-muted">{d.draftMissingBody}</p><Link href="/" className="btn-primary mt-6">{d.backToShop}</Link></div>;
  }
  if (!data || !key) return <div className="hl hl-day is-ready"><p className="hl-loading" role="status">…</p></div>;

  const c = clampContent(withDefaults(data.draft.content));
  const view: LetterView = {
    lang: c.lang, features: featuresOf(c), music: musicView(c.music), recipient: c.recipient, signature: c.signature, body: c.body,
    flower: c.flower, table: c.table, light: c.light, paper: c.paper,
    moments: c.moments.map(({ photo, ...m }) => ({ ...m, photoUrl: photo ? data.urls[photo.path] ?? null : null, photo_x: photo?.x ?? 50, photo_y: photo?.y ?? 50, photo_zoom: photo?.zoom ?? 1 })),
    openWhen: c.openWhen.filter(o => o.title || o.body), voiceUrl: data.draft.voicePath ? data.urls[data.draft.voicePath] ?? null : null, replied: false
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
            <Checkout d={d} id={id} editKey={key} lang={lang} c={c} data={data} flush={async () => true} onDone={(secret, code) => { rememberOrder(secret, code); router.push(`/o/${secret}?pay=1`); }} />
          </div>
        </div>
      )}
      <div className="fixed left-4 bottom-20 z-40"><Messenger url={messenger} label={d.messenger} inline /></div>
    </main>
  );
}
