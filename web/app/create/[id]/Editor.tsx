'use client';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { DraftContent, Features, Lang, Moment, Template } from '@/lib/types';
import { FLOWERS, LIGHTS, PAPERS, PAPER_HEX, TABLES } from '@/lib/types';
import { t, money, templateName, type Dict } from '@/lib/i18n';
import { songEmbed } from '@/lib/song';
import { resizePhoto, audioDuration } from '@/lib/media';
import { api, draftKey, rememberOrder, touchDraft, uploadSigned } from '@/lib/client';
import { FLOWER_IMAGES } from '@/lib/assets';
import { Choice } from '@/app/templates/[slug]/Demo';
import { KeepsakeStep, type KeepsakePick } from '@/components/keepsake/KeepsakeStep';
import { defaultNames } from '@/lib/keepsake-shared';

const MapView = dynamic(() => import('@/components/letter/MapView').then(m => m.MapView), { ssr: false, loading: () => <div className="h-[200px] rounded-btn bg-surface-strong" /> });

type Draft = { id: string; template_id: string; content: DraftContent; hasPassword: boolean; unlockAt: string | null; voicePath: string | null };
type Loaded = { draft: Draft; templates: Template[]; urls: Record<string, string>; order: { code: string; status: string } | null };
const STEPS = ['look', 'letter', 'moments', 'extras', 'preview'] as const;
type Step = (typeof STEPS)[number];
const rid = () => Math.random().toString(36).slice(2, 10);
const EXT = (f: File) => (f.name.split('.').pop() || '').toLowerCase();

export function Editor({ id, lang }: { id: string; lang: Lang }) {
  const d = t(lang);
  const router = useRouter();
  const [key, setKey] = useState<string | null | undefined>(undefined);
  const [data, setData] = useState<Loaded | null>(null);
  const [loadErr, setLoadErr] = useState('');
  const [c, setC] = useState<DraftContent | null>(null);
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [save, setSave] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [step, setStep] = useState<Step>('look');
  const dirty = useRef(false);

  useEffect(() => { setKey(draftKey(id)); }, [id]);
  const load = useCallback(async (k: string) => {
    const r = await api<{ draft: Draft; templates: Template[]; urls: Record<string, string>; order: Loaded['order'] }>(`/api/drafts/${id}`, { editKey: k, cache: 'no-store' });
    if (!r.ok) { setLoadErr(r.status === 404 ? 'missing' : r.status === 0 ? d.network : d.errBody); return; }
    setData(r.data); setC(r.data.draft.content); setUrls(r.data.urls);
  }, [id, d]);
  useEffect(() => { if (key) load(key); }, [key, load]);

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
        {step === 'preview' && <Checkout d={d} id={id} editKey={key} lang={lang} tpl={tpl} names={defaultNames(c.signature, c.recipient)} flush={flush} onDone={(secret, code) => { rememberOrder(secret, code); router.push(`/o/${secret}`); }} />}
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

type StepProps = { d: Dict; c: DraftContent; tpl: Template; edit: (p: Partial<DraftContent>) => void; upgradeFor: (need: (f: Features, t: Template) => boolean) => Template | null; changeTemplate: (slug: string) => void; lang: Lang };

/** A feature this template doesn't include: shown, marked, with an upgrade that keeps everything. */
function Locked({ d, lang, title, target, changeTemplate }: { d: Dict; lang: Lang; title: string; target: Template | null; changeTemplate: (s: string) => void }) {
  if (!target) return null;
  return (
    <div className="card p-4 bg-surface-soft">
      <p className="text-title font-semibold">{title}</p>
      <p className="mt-1 text-small text-muted">{d.availableIn(templateName(target, lang))}. {d.keepsContent}</p>
      <button type="button" className="btn-secondary mt-3 h-11" onClick={() => changeTemplate(target.slug)}>{d.upgradeTo(templateName(target, lang), money(target.price_mnt))}</button>
    </div>
  );
}

function LookStep({ d, c, edit }: StepProps) {
  return (
    <div className="grid gap-8">
      <fieldset>
        <legend className="label">{d.flower}</legend>
        <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
          {FLOWERS.map(f => (
            <button key={f} type="button" aria-pressed={c.flower === f} onClick={() => edit({ flower: f })}
              className={`rounded-card border p-2 text-small font-medium ${c.flower === f ? 'border-2 border-accent' : 'border-hairline'}`}>
              <span className="block h-20 bg-surface-soft rounded-btn overflow-hidden"><img src={FLOWER_IMAGES[f][0]} alt="" className="mx-auto h-full w-auto object-contain" /></span>
              <span className="mt-1 block">{d.flowers[f]}</span>
            </button>
          ))}
        </div>
      </fieldset>
      <Choice label={d.table} options={TABLES} value={c.table} names={d.tables} onChange={v => edit({ table: v as DraftContent['table'] })} />
      <Choice label={d.light} options={LIGHTS} value={c.light} names={d.lights} onChange={v => edit({ light: v as DraftContent['light'] })} />
      <fieldset>
        <legend className="label">{d.paper}</legend>
        <div className="flex gap-2">
          {PAPERS.map(p => (
            <button key={p} type="button" aria-pressed={c.paper === p} aria-label={d.papers[p]} title={d.papers[p]} onClick={() => edit({ paper: p })}
              className={`h-11 w-11 rounded-pill border ${c.paper === p ? 'border-2 border-accent' : 'border-hairline'}`} style={{ background: PAPER_HEX[p] }} />
          ))}
        </div>
      </fieldset>
      <Choice label={d.letterLang} options={['mn', 'en']} value={c.lang} names={{ mn: 'Монгол', en: 'English' }} onChange={v => edit({ lang: v as Lang })} />
    </div>
  );
}

function LetterStep({ d, c, tpl, edit, upgradeFor, changeTemplate, lang }: StepProps) {
  const n = [...c.body].length;
  const over = n - tpl.max_chars;
  const bigger = upgradeFor((_, x) => x.max_chars > tpl.max_chars);
  return (
    <div className="grid gap-6">
      <div><label className="label" htmlFor="rc">{d.recipient}</label><input id="rc" className="field" value={c.recipient} placeholder={d.recipientPh} maxLength={60} onChange={e => edit({ recipient: e.target.value })} /></div>
      <div>
        <label className="label" htmlFor="bd">{d.letter}</label>
        <textarea id="bd" className="field-area min-h-[320px] font-[family-name:var(--font-lora)] leading-relaxed" value={c.body} onChange={e => edit({ body: e.target.value })} aria-describedby="cnt" />
        <p id="cnt" className={`mt-1 text-small ${over > 0 ? 'text-error font-semibold' : 'text-muted'}`} aria-live="polite">{d.charCount(n, tpl.max_chars)}{over > 0 ? ` · ${d.overLimit(over)}` : ''}</p>
        {over > 0 && <div className="mt-3"><Locked d={d} lang={lang} title={d.charsN(bigger?.max_chars ?? 0)} target={bigger} changeTemplate={changeTemplate} /></div>}
      </div>
      <div><label className="label" htmlFor="sg">{d.signature}</label><input id="sg" className="field" value={c.signature} placeholder={d.signaturePh} maxLength={60} onChange={e => edit({ signature: e.target.value })} /></div>
    </div>
  );
}

function MomentsStep({ d, c, tpl, edit, upgradeFor, changeTemplate, lang, id, editKey, urls, setUrls }: StepProps & { id: string; editKey: string; urls: Record<string, string>; setUrls: (f: (u: Record<string, string>) => Record<string, string>) => void }) {
  const f = tpl.features;
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  if (tpl.max_moments === 0) return <Locked d={d} lang={lang} title={d.steps.moments} target={upgradeFor(x => x.photos)} changeTemplate={changeTemplate} />;
  const setM = (i: number, p: Partial<Moment>) => edit({ moments: c.moments.map((m, k) => (k === i ? { ...m, ...p } : m)) });
  const blank = (): Moment => ({ id: rid(), title: '', text: '', date: '', photo: null, place: null, song: '' });

  const upload = async (file: File) => {
    const blob = await resizePhoto(file).catch(() => null);
    if (!blob) return null;
    const r = await api<{ path: string; signedUrl: string; readUrl: string | null }>(`/api/drafts/${id}/upload`, { method: 'POST', editKey, json: { kind: 'photo', ext: 'jpg' } });
    if (!r.ok || !(await uploadSigned(r.data.signedUrl, blob))) return null;
    const local = URL.createObjectURL(blob);
    setUrls(u => ({ ...u, [r.data.path]: local }));
    return r.data.path;
  };
  const many = async (files: FileList) => {
    setBusy(true); setErr('');
    const room = tpl.max_moments - c.moments.length;
    const added: Moment[] = [];
    for (const file of Array.from(files).slice(0, Math.max(0, room))) {
      const path = await upload(file);
      if (!path) { setErr(d.uploadFailed); continue; }
      added.push({ ...blank(), photo: { path, x: 50, y: 50, zoom: 1 }, date: file.lastModified ? new Date(file.lastModified).toISOString().slice(0, 10) : '' });
    }
    edit({ moments: [...c.moments, ...added] });
    setBusy(false);
  };

  return (
    <div className="grid gap-5">
      <p className="text-small text-muted">{d.momentsN(tpl.max_moments)} · {c.moments.length}/{tpl.max_moments}</p>
      {c.moments.map((m, i) => (
        <div key={m.id} className={`card p-4 ${i >= tpl.max_moments ? 'opacity-50' : ''}`}>
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-title font-semibold">{d.moment} {i + 1}</h3>
            <div className="flex gap-1">
              <button type="button" className="btn-text text-small" disabled={i === 0} onClick={() => { const a = [...c.moments]; [a[i - 1], a[i]] = [a[i], a[i - 1]]; edit({ moments: a }); }}>{d.moveUp}</button>
              <button type="button" className="btn-text text-small" disabled={i === c.moments.length - 1} onClick={() => { const a = [...c.moments]; [a[i + 1], a[i]] = [a[i], a[i + 1]]; edit({ moments: a }); }}>{d.moveDown}</button>
              <button type="button" className="btn-text text-small text-error" onClick={() => edit({ moments: c.moments.filter((_, k) => k !== i) })}>{d.remove}</button>
            </div>
          </div>
          <div className="mt-3 grid gap-3">
            <input className="field" placeholder={d.momentTitle} aria-label={d.momentTitle} value={m.title} maxLength={80} onChange={e => setM(i, { title: e.target.value })} />
            <textarea className="field-area min-h-[96px]" placeholder={d.momentText} aria-label={d.momentText} value={m.text} maxLength={800} onChange={e => setM(i, { text: e.target.value })} />
            {f.photos ? (
              <>
                <div><label className="label">{d.date}</label><input type="date" className="field" value={m.date} onChange={e => setM(i, { date: e.target.value })} /></div>
                <PhotoField d={d} m={m} url={m.photo ? urls[m.photo.path] : undefined} onFile={async file => { setErr(''); const p = await upload(file); if (p) setM(i, { photo: { path: p, x: 50, y: 50, zoom: 1 } }); else setErr(d.uploadFailed); }} onChange={photo => setM(i, { photo })} />
              </>
            ) : null}
            {f.place ? <PlaceField d={d} m={m} onChange={place => setM(i, { place })} /> : null}
            {f.song ? <SongField d={d} m={m} onChange={song => setM(i, { song })} /> : null}
          </div>
        </div>
      ))}
      {err && <p className="text-small text-error" role="alert">{err}</p>}
      {c.moments.length < tpl.max_moments && (
        <div className="flex flex-wrap gap-3">
          <button type="button" className="btn-secondary" onClick={() => edit({ moments: [...c.moments, blank()] })}>{d.addMoment}</button>
          {f.photos && (
            <label className="btn-secondary cursor-pointer">
              {busy ? d.uploading : d.uploadPhotos}
              <input type="file" accept="image/*" multiple className="sr-only" disabled={busy} onChange={e => { if (e.target.files?.length) many(e.target.files); e.target.value = ''; }} />
            </label>
          )}
        </div>
      )}
      {f.photos && <p className="text-caption text-muted">{d.uploadPhotosHint}</p>}
      {!f.place && <Locked d={d} lang={lang} title={`${d.place}, ${d.song}`} target={upgradeFor(x => x.place && x.song)} changeTemplate={changeTemplate} />}
      {c.moments.length >= tpl.max_moments && <Locked d={d} lang={lang} title={d.momentsN(upgradeFor((_, x) => x.max_moments > tpl.max_moments)?.max_moments ?? 0)} target={upgradeFor((_, x) => x.max_moments > tpl.max_moments)} changeTemplate={changeTemplate} />}
    </div>
  );
}

function PhotoField({ d, m, url, onFile, onChange }: { d: Dict; m: Moment; url?: string; onFile: (f: File) => Promise<void>; onChange: (p: Moment['photo']) => void }) {
  const [busy, setBusy] = useState(false);
  const p = m.photo;
  return (
    <div>
      {p && url ? (
        <div className="grid gap-3 sm:grid-cols-[160px_1fr] items-start">
          <div className="aspect-square overflow-hidden rounded-btn bg-surface-strong"><img src={url} alt="" className="h-full w-full object-cover" style={{ objectPosition: `${p.x}% ${p.y}%`, transform: `scale(${p.zoom})`, transformOrigin: `${p.x}% ${p.y}%` }} /></div>
          <fieldset className="grid gap-2">
            <legend className="label">{d.crop}</legend>
            {(['zoom', 'x', 'y'] as const).map(k => (
              <label key={k} className="flex items-center gap-3 text-small">
                <span className="w-24 text-muted">{k === 'zoom' ? d.zoom : k === 'x' ? d.posX : d.posY}</span>
                <input type="range" className="flex-1 accent-[#222]" min={k === 'zoom' ? 1 : 0} max={k === 'zoom' ? 3 : 100} step={k === 'zoom' ? 0.05 : 1} value={p[k]} onChange={e => onChange({ ...p, [k]: +e.target.value })} />
              </label>
            ))}
            <div className="flex gap-3">
              <label className="btn-text text-small cursor-pointer">{d.changePhoto}<input type="file" accept="image/*" className="sr-only" onChange={async e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) { setBusy(true); await onFile(f); setBusy(false); } }} /></label>
              <button type="button" className="btn-text text-small" onClick={() => onChange(null)}>{d.removePhoto}</button>
            </div>
          </fieldset>
        </div>
      ) : (
        <label className="btn-secondary h-11 cursor-pointer">{busy ? d.uploading : d.addPhoto}
          <input type="file" accept="image/*" className="sr-only" disabled={busy} onChange={async e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) { setBusy(true); await onFile(f); setBusy(false); } }} />
        </label>
      )}
    </div>
  );
}

function PlaceField({ d, m, onChange }: { d: Dict; m: Moment; onChange: (p: Moment['place']) => void }) {
  const pl = m.place ?? { name: '', lat: null, lng: null };
  return (
    <div className="grid gap-2">
      <label className="label mb-0">{d.place}</label>
      <input className="field" placeholder={d.placeName} value={pl.name} maxLength={120} onChange={e => onChange({ ...pl, name: e.target.value })} />
      <p className="text-caption text-muted">{d.pinHint}</p>
      <MapView lat={pl.lat} lng={pl.lng} height={200} onPick={(lat, lng) => onChange({ ...pl, lat, lng })} />
      {pl.lat != null && <button type="button" className="btn-text text-small w-fit" onClick={() => onChange(pl.name ? { ...pl, lat: null, lng: null } : null)}>{d.clearPin}</button>}
    </div>
  );
}

function SongField({ d, m, onChange }: { d: Dict; m: Moment; onChange: (s: string) => void }) {
  const [v, setV] = useState(m.song);
  const bad = v.trim() !== '' && !songEmbed(v);
  return (
    <div>
      <label className="label">{d.song}</label>
      <input className="field" inputMode="url" placeholder="https://open.spotify.com/track/…" value={v} onChange={e => { setV(e.target.value); if (!e.target.value.trim() || songEmbed(e.target.value)) onChange(e.target.value.trim()); }} aria-invalid={bad} />
      <p className={`mt-1 text-caption ${bad ? 'text-error' : 'text-muted'}`}>{bad ? d.songBad : d.songHint}</p>
    </div>
  );
}

function ExtrasStep({ d, c, tpl, edit, upgradeFor, changeTemplate, lang, id, editKey, draft, urls, setUrls }: StepProps & { id: string; editKey: string; draft: Draft; urls: Record<string, string>; setUrls: (f: (u: Record<string, string>) => Record<string, string>) => void }) {
  const f = tpl.features;
  const [pw, setPw] = useState('');
  const [hasPw, setHasPw] = useState(draft.hasPassword);
  const [unlock, setUnlock] = useState(draft.unlockAt ? draft.unlockAt.slice(0, 16) : '');
  const [voice, setVoice] = useState(draft.voicePath);
  const [msg, setMsg] = useState('');
  const put = (json: Record<string, unknown>) => api(`/api/drafts/${id}`, { method: 'PUT', editKey, json });
  const lockFor = (k: keyof Features) => upgradeFor(x => !!x[k]);

  return (
    <div className="grid gap-6">
      {f.password ? (
        <div className="card p-4">
          <p className="text-title font-semibold">{d.password}</p>
          <p className="mt-1 text-small text-muted">{hasPw ? d.passwordSet : d.passwordHint}</p>
          <div className="mt-3 flex gap-2">
            <input className="field h-12" type="text" autoComplete="off" value={pw} onChange={e => setPw(e.target.value)} aria-label={d.password} minLength={6} />
            <button type="button" className="btn-secondary h-12 shrink-0" disabled={pw.length < 6} onClick={async () => { const r = await api(`/api/drafts/${id}/password`, { method: 'POST', editKey, json: { password: pw } }); if (r.ok) { setHasPw(true); setPw(''); } else setMsg(d.saveFailed); }}>{d.setPassword}</button>
          </div>
          {hasPw && <button type="button" className="btn-text text-small mt-2" onClick={async () => { const r = await api(`/api/drafts/${id}/password`, { method: 'POST', editKey, json: { password: '' } }); if (r.ok) setHasPw(false); }}>{d.removePassword}</button>}
        </div>
      ) : <Locked d={d} lang={lang} title={d.feature.password} target={lockFor('password')} changeTemplate={changeTemplate} />}

      {f.countdown ? (
        <div className="card p-4">
          <label className="text-title font-semibold" htmlFor="ua">{d.unlockAt}</label>
          <p className="mt-1 text-small text-muted">{d.unlockHint}</p>
          <input id="ua" type="datetime-local" className="field mt-3" value={unlock} onChange={async e => { setUnlock(e.target.value); const r = await put({ unlockAt: e.target.value ? new Date(e.target.value).toISOString() : null }); if (!r.ok) setMsg(d.saveFailed); }} />
        </div>
      ) : <Locked d={d} lang={lang} title={d.feature.countdown} target={lockFor('countdown')} changeTemplate={changeTemplate} />}

      {f.voice ? (
        <div className="card p-4">
          <p className="text-title font-semibold">{d.voice}</p>
          <p className="mt-1 text-small text-muted">{d.voiceHint}</p>
          {voice && urls[voice] && <audio className="mt-3 w-full" controls src={urls[voice]} />}
          <div className="mt-3 flex gap-3">
            <label className="btn-secondary h-11 cursor-pointer">{d.addVoice}
              <input type="file" accept="audio/*" className="sr-only" onChange={async e => {
                const file = e.target.files?.[0]; e.target.value = ''; setMsg('');
                if (!file) return;
                if ((await audioDuration(file)) > 125) { setMsg(d.voiceTooLong); return; }
                const ext = EXT(file) || 'm4a';
                const r = await api<{ path: string; signedUrl: string }>(`/api/drafts/${id}/upload`, { method: 'POST', editKey, json: { kind: 'voice', ext } });
                if (!r.ok || !(await uploadSigned(r.data.signedUrl, file))) { setMsg(d.uploadFailed); return; }
                await put({ voicePath: r.data.path });
                setUrls(u => ({ ...u, [r.data.path]: URL.createObjectURL(file) }));
                setVoice(r.data.path);
              }} />
            </label>
            {voice && <button type="button" className="btn-text text-small" onClick={async () => { await put({ voicePath: null }); setVoice(null); }}>{d.removeVoice}</button>}
          </div>
        </div>
      ) : <Locked d={d} lang={lang} title={d.feature.voice} target={lockFor('voice')} changeTemplate={changeTemplate} />}

      {f.open_when > 0 ? (
        <div className="card p-4 grid gap-3">
          <p className="text-title font-semibold">{d.openWhen}</p>
          {c.openWhen.map((o, i) => (
            <div key={o.id} className="grid gap-2 border-t border-hairline-soft pt-3">
              <input className="field" placeholder={d.openWhenPh} value={o.title} maxLength={80} onChange={e => edit({ openWhen: c.openWhen.map((x, k) => (k === i ? { ...x, title: e.target.value } : x)) })} />
              <textarea className="field-area min-h-[110px]" value={o.body} maxLength={2000} aria-label={o.title || d.openWhen} onChange={e => edit({ openWhen: c.openWhen.map((x, k) => (k === i ? { ...x, body: e.target.value } : x)) })} />
              <button type="button" className="btn-text text-small w-fit text-error" onClick={() => edit({ openWhen: c.openWhen.filter((_, k) => k !== i) })}>{d.remove}</button>
            </div>
          ))}
          {c.openWhen.length < f.open_when && <button type="button" className="btn-secondary w-fit" onClick={() => edit({ openWhen: [...c.openWhen, { id: rid(), title: '', body: '' }] })}>{d.addOpenWhen}</button>}
        </div>
      ) : <Locked d={d} lang={lang} title={d.feature.open_when} target={lockFor('open_when')} changeTemplate={changeTemplate} />}

      {!f.reply && <Locked d={d} lang={lang} title={`${d.feature.reply}, ${d.feature.day_night}`} target={lockFor('reply')} changeTemplate={changeTemplate} />}
      {msg && <p className="text-small text-error" role="alert">{msg}</p>}
    </div>
  );
}

type CheckoutProps = { d: Dict; id: string; editKey: string; lang: Lang; tpl: Template; flush: () => Promise<boolean>; onDone: (secret: string, code: string) => void };

/** After the preview: the optional 3D keepsake step, then "Get my letter". */
export function Checkout(props: CheckoutProps & { names: string }) {
  const [stage, setStage] = useState<'keepsake' | 'order'>('keepsake');
  const [pick, setPick] = useState<KeepsakePick | null>(null);
  return stage === 'keepsake'
    ? <div className="card p-5"><KeepsakeStep id={props.id} editKey={props.editKey} lang={props.lang} defaultNames={props.names} initial={pick} onDone={p => { setPick(p); setStage('order'); }} /></div>
    : <OrderStep {...props} keepsake={pick} onBack={() => setStage('keepsake')} />;
}

/** "Get my letter": name, phone (8 digits), optional email → the private order page. */
export function OrderStep({ d, id, editKey, lang, tpl, flush, onDone, keepsake, onBack }: CheckoutProps & { keepsake: KeepsakePick | null; onBack: () => void }) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [errs, setErrs] = useState<string[]>([]);
  const phoneOk = /^[0-9]{8}$/.test(phone);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const local = [...(!name.trim() ? [d.nameNeeded] : []), ...(!phoneOk ? [d.phoneBad] : [])];
    if (local.length) { setErrs(local); return; }
    setBusy(true); setErrs([]);
    if (!(await flush())) { setBusy(false); setErrs([d.saveFailed]); return; }
    const r = await api<{ secret: string; code: string; problems?: string[] }>(`/api/drafts/${id}/order`, { method: 'POST', editKey, json: { name, phone, email, lang, keepsake: keepsake?.choice ?? null } });
    setBusy(false);
    if (r.ok) return onDone(r.data.secret, r.data.code);
    const e2 = r.data.error;
    setErrs(e2 === 'content' ? r.data.problems ?? [] : e2 === 'open' ? [d.openOrder(String((r.data as { code?: string }).code))] : e2 === 'phone' ? [d.phoneBad] : e2 === 'phone_busy' ? [d.phoneBusy] : e2 === 'keepsake_names' ? [d.ksNamesBad] : e2 === 'keepsake_delivery' ? [d.ksDeliveryBad] : e2 === 'rate' ? [d.tooMany] : r.status === 0 ? [d.network] : [d.errBody]);
  };
  const saved = useMemo(() => { try { return JSON.parse(localStorage.getItem('hairt:me') || '{}'); } catch { return {}; } }, []);
  useEffect(() => { if (saved.name) setName(saved.name); if (saved.phone) setPhone(saved.phone); }, [saved]);
  useEffect(() => { try { localStorage.setItem('hairt:me', JSON.stringify({ name, phone })); } catch { /* ignore */ } }, [name, phone]);
  return (
    <form onSubmit={submit} className="card p-5 grid gap-4" noValidate>
      <div>
        <h2 className="text-display-sm font-semibold">{d.getLetter}</h2>
        <p className="mt-1 text-small text-muted">{d.getLetterSub}</p>
        {keepsake ? (
          <dl className="mt-3 grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 text-small">
            <dt>{d.ksLetter}: {templateName(tpl, lang)}</dt><dd className="text-right">{money(tpl.price_mnt)}</dd>
            <dt>{d.ksItem}: {lang === 'en' ? keepsake.product.name_en : keepsake.product.name_mn} · {keepsake.choice.names}</dt><dd className="text-right">{money(keepsake.keepsakeMnt)}</dd>
            <dt>{d.ksShip}: {keepsake.choice.delivery.method === 'delivery' ? d.ksDeliver : d.ksPickup}</dt><dd className="text-right">{money(keepsake.deliveryMnt)}</dd>
            <dt className="font-semibold border-t border-hairline pt-1">{d.ksTotal}</dt><dd className="text-right font-semibold border-t border-hairline pt-1">{money(tpl.price_mnt + keepsake.keepsakeMnt + keepsake.deliveryMnt)}</dd>
          </dl>
        ) : <p className="mt-2 text-title font-semibold">{templateName(tpl, lang)} · {money(tpl.price_mnt)}</p>}
        <button type="button" className="btn-text text-small mt-1" onClick={onBack}>← {d.ksTitle}</button>
      </div>
      <div><label className="label" htmlFor="nm">{d.yourName}</label><input id="nm" className="field" autoComplete="name" value={name} maxLength={80} onChange={e => setName(e.target.value)} /></div>
      <div>
        <label className="label" htmlFor="ph">{d.phone}</label>
        <input id="ph" className="field" inputMode="numeric" autoComplete="tel-national" value={phone} onChange={e => setPhone(e.target.value.replace(/\D/g, '').slice(0, 8))} aria-invalid={phone.length > 0 && !phoneOk} aria-describedby="phh" />
        <p id="phh" className={`mt-1 text-caption ${phone.length === 8 || !phone ? 'text-muted' : 'text-error'}`}>{d.phoneHint}</p>
      </div>
      <div><label className="label" htmlFor="em">{d.emailOpt}</label><input id="em" className="field" type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} /><p className="mt-1 text-caption text-muted">{d.emailHint}</p></div>
      {errs.length > 0 && <div role="alert" className="text-small text-error"><p className="font-semibold">{d.fixFirst}</p><ul className="list-disc pl-5">{errs.map(x => <li key={x}>{x}</li>)}</ul></div>}
      <button type="submit" className="btn-primary" disabled={busy}>{busy ? d.sending : d.toPayment}</button>
    </form>
  );
}
