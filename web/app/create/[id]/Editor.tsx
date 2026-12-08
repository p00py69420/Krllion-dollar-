'use client';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { DraftContent, Features, Lang, Template } from '@/lib/types';
import { t, templateName } from '@/lib/i18n';
import { api, draftKey, rememberOrder, touchDraft } from '@/lib/client';
import { useClientValue } from '@/lib/hooks';
import { defaultNames } from '@/lib/keepsake-shared';
import type { Loaded } from './editor-types';
import { LookStep, LetterStep, MomentsStep, ExtrasStep } from './steps';
import { Checkout } from './checkout';

export { Checkout };


const STEPS = ['look', 'letter', 'moments', 'extras', 'preview'] as const;
type Step = (typeof STEPS)[number];
const fetchDraft = (id: string, editKey: string) => api<Loaded>(`/api/drafts/${id}`, { editKey, cache: 'no-store' });

export function Editor({ id, lang }: { id: string; lang: Lang }) {
  const d = t(lang);
  const router = useRouter();
  /** undefined while hydrating, null when this browser has no edit key for the draft. */
  const key = useClientValue<string | null | undefined>(() => draftKey(id), undefined);
  const [data, setData] = useState<Loaded | null>(null);
  const [loadErr, setLoadErr] = useState('');
  const [c, setC] = useState<DraftContent | null>(null);
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [save, setSave] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [step, setStep] = useState<Step>('look');
  const dirty = useRef(false);

  const apply = useCallback((r: Awaited<ReturnType<typeof fetchDraft>>) => {
    if (!r.ok) { setLoadErr(r.status === 404 ? 'missing' : r.status === 0 ? d.network : d.errBody); return; }
    setData(r.data); setC(r.data.draft.content); setUrls(r.data.urls);
  }, [d]);
  const load = useCallback(async (k: string) => apply(await fetchDraft(id, k)), [id, apply]);
  useEffect(() => {
    if (!key) return;
    let live = true;
    fetchDraft(id, key).then(r => { if (live) apply(r); });
    return () => { live = false; };
  }, [id, key, apply]);

  const tpl = data?.templates.find(x => x.id === data.draft.template_id) ?? null;

  // Autosave 700 ms after the last change.
  const edit = useCallback((p: Partial<DraftContent>) => { dirty.current = true; setC(prev => (prev ? { ...prev, ...p } : prev)); }, []);
  useEffect(() => {
    if (!c || !key || !dirty.current) return;
    setSave('saving');
    const tm = setTimeout(async () => {
      const r = await api(`/api/drafts/${id}`, { method: 'PUT', editKey: key, json: { content: c } });
      setSave(r.ok ? 'saved' : 'error');
      if (r.ok) { dirty.current = false; touchDraft(id, c.recipient); }
    }, 700);
    return () => clearTimeout(tm);
  }, [c, id, key]);
  const flush = async () => {
    if (!dirty.current || !c || !key) return true;
    const r = await api(`/api/drafts/${id}`, { method: 'PUT', editKey: key, json: { content: c } });
    if (r.ok) dirty.current = false;
    setSave(r.ok ? 'saved' : 'error');
    return r.ok;
  };

  if (key === null || loadErr === 'missing') {
    return (
      <div className="mx-auto max-w-[560px] px-6 py-16">
        <h1 className="text-display-lg font-semibold">{d.draftMissing}</h1>
        <p className="mt-2 text-body text-muted">{d.draftMissingBody}</p>
        <Link href="/" className="btn-primary mt-6">{d.backToShop}</Link>
      </div>
    );
  }
  if (loadErr) return <div className="mx-auto max-w-[560px] px-6 py-16"><p className="text-body" role="alert">{loadErr}</p><button className="btn-secondary mt-4" onClick={() => { setLoadErr(''); if (key) load(key); }}>{d.retry}</button></div>;
  if (!data || !c || !tpl || !key) return <div className="mx-auto max-w-[560px] px-6 py-16 text-muted" role="status">{d.saving.replace('Saving', 'Loading').replace('Хадгалж', 'Ачаалж')}</div>;

  const i = STEPS.indexOf(step);
  const upgradeFor = (need: (f: Features, t: Template) => boolean) => data.templates.filter(x => x.active && x.sort > tpl.sort).find(x => need(x.features, x)) ?? null;
  const changeTemplate = async (slug: string) => {
    await flush();
    const r = await api(`/api/drafts/${id}/template`, { method: 'POST', editKey: key, json: { slug } });
    if (r.ok) await load(key);
    else alert(r.data.error === 'locked' ? d.openOrder(String((r.data as { code?: string }).code ?? '')) : d.saveFailed);
  };
  const props = { d, c, tpl, edit, upgradeFor, changeTemplate, lang };

  return (
    <div className="mx-auto max-w-[720px] px-4 sm:px-6 pb-32">
      <div className="sticky top-20 z-20 -mx-4 sm:-mx-6 px-4 sm:px-6 py-3 bg-canvas border-b border-hairline">
        <div className="flex items-center justify-between gap-3 text-small">
          <span className="font-semibold">{d.stepOf(i + 1, STEPS.length)} · {d.steps[step]}</span>
          <span className={save === 'error' ? 'text-error' : 'text-muted'} role="status">{save === 'saving' ? d.saving : save === 'saved' ? d.savedAll : save === 'error' ? d.saveFailed : templateName(tpl, lang)}</span>
        </div>
        <div className="mt-2 h-1 rounded-pill bg-surface-strong" aria-hidden="true"><div className="h-1 rounded-pill bg-ink transition-[width]" style={{ width: `${((i + 1) / STEPS.length) * 100}%` }} /></div>
      </div>
      {data.order && <p className="mt-4 rounded-btn bg-surface-soft p-3 text-small">{d.openOrder(data.order.code)} <Link className="underline" href="/find">{d.findOrder}</Link></p>}

      <div className="mt-6">
        {step === 'look' && <LookStep {...props} />}
        {step === 'letter' && <LetterStep {...props} />}
        {step === 'moments' && <MomentsStep {...props} id={id} editKey={key} urls={urls} setUrls={setUrls} />}
        {step === 'extras' && <ExtrasStep {...props} id={id} editKey={key} draft={data.draft} urls={urls} setUrls={setUrls} />}
        {step === 'preview' && <Checkout d={d} id={id} editKey={key} lang={lang} tpl={tpl} names={defaultNames(c.signature, c.recipient)} flush={flush} onDone={(secret, code) => { rememberOrder(secret, code); router.push(`/o/${secret}?pay=1`); }} />}
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-hairline bg-canvas">
        <div className="mx-auto max-w-[720px] px-4 sm:px-6 py-3 flex gap-3">
          <button type="button" className="btn-secondary flex-1" disabled={i === 0} onClick={() => { setStep(STEPS[i - 1]); scrollTo(0, 0); }}>{d.back}</button>
          {step === 'preview' ? (
            <button type="button" className="btn-secondary flex-1" onClick={async () => { await flush(); router.push(`/create/${id}/preview`); }}>{d.steps.preview}</button>
          ) : (
            <button type="button" className="btn-primary flex-1" onClick={() => { setStep(STEPS[i + 1]); scrollTo(0, 0); }}>{d.next}</button>
          )}
        </div>
      </div>
    </div>
  );
}

