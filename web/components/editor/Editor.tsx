'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import type { Features, Flower, Lang, Light, MomentRow, OpenWhenRow, Paper, Template } from '@/lib/types';
import { FLOWERS, LIGHTS, PAPERS, PAPER_HEX } from '@/lib/types';
import { t, money, templateName } from '@/lib/i18n';
import { songEmbed } from '@/lib/song';
import { supabaseBrowser } from '@/lib/supabase/client';
import { resizePhoto, audioDuration } from '@/lib/media';
import { OtpLogin } from '@/components/shop/OtpLogin';

const MapView = dynamic(() => import('@/components/letter/MapView').then(m => m.MapView), { ssr: false, loading: () => <div className="hx-map" style={{ height: 220 }} /> });

type LetterFields = { template_id: string; lang: Lang; recipient_name: string; signature: string; body: string; flower: Flower; light: Light; paper: Paper; unlock_at: string | null; voice_path: string | null };
type M = Omit<MomentRow, 'id' | 'letter_id'> & { id: string; saved: boolean; photoUrl: string | null };
type OW = { id: string; saved: boolean; title: string; body: string };

const DEFAULTS: LetterFields = { template_id: '', lang: 'mn', recipient_name: '', signature: '', body: '', flower: 'rose', light: 'morning', paper: 'ivory', unlock_at: null, voice_path: null };
const LOCAL_KEY = 'hairt-local-draft';
const tmpId = () => 'tmp-' + Math.random().toString(36).slice(2);
const newMoment = (position: number): M => ({ id: tmpId(), saved: false, position, title: '', text: '', photo_path: null, photo_x: 50, photo_y: 50, photo_zoom: 1, place_name: null, lat: null, lng: null, song_url: null, photoUrl: null });

type Props = {
  uiLang: Lang;
  templates: Template[];
  initial: Partial<LetterFields>;
  userId?: string;
  letterId?: string;
  status?: 'draft' | 'paid' | 'revoked';
  passwordSet?: boolean;
  initialMoments?: (MomentRow & { photoUrl: string | null })[];
  initialOpenWhen?: OpenWhenRow[];
  voiceUrl?: string | null;
};

export function Editor(p: Props) {
  const d = t(p.uiLang);
  const sb = supabaseBrowser();
  const router = useRouter();
  const local = !p.letterId;
  const [f, setF] = useState<LetterFields>({ ...DEFAULTS, ...p.initial } as LetterFields);
  const [moments, setMoments] = useState<M[]>(() => (p.initialMoments ?? []).map(m => ({ ...m, saved: true })));
  const [ow, setOw] = useState<OW[]>(() => (p.initialOpenWhen ?? []).map(o => ({ id: o.id, saved: true, title: o.title, body: o.body })));
  const [save, setSave] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [loginOpen, setLoginOpen] = useState(false);
  const [voiceUrl, setVoiceUrl] = useState<string | null>(p.voiceUrl ?? null);
  const [voiceErr, setVoiceErr] = useState('');
  const [pwSet, setPwSet] = useState(!!p.passwordSet);
  const [pw, setPw] = useState('');
  const paid = p.status && p.status !== 'draft';

  const tpl = p.templates.find(x => x.id === f.template_id) ?? p.templates[0];
  const feat: Features = tpl.features;
  const chars = [...f.body].length;
  const over = chars - tpl.max_chars;

  /* ---------- local drafts (not signed in) ---------- */
  useEffect(() => {
    if (!local) return;
    try {
      const raw = localStorage.getItem(LOCAL_KEY);
      if (raw) {
        const s = JSON.parse(raw);
        setF(x => ({ ...x, ...s.f, template_id: p.initial.template_id || s.f.template_id }));
        if (Array.isArray(s.moments)) setMoments(s.moments.map((m: M) => ({ ...m, photo_path: null, photoUrl: null })));
        if (Array.isArray(s.ow)) setOw(s.ow);
      }
    } catch { /* ignore */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [local]);

  /* ---------- autosave ---------- */
  const firstRun = useRef(true);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (firstRun.current) { firstRun.current = false; return; }
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      if (local) return;
      setSave('saving');
      const { error } = await sb.from('letters').update({
        template_id: f.template_id, lang: f.lang, recipient_name: f.recipient_name, signature: f.signature, body: f.body,
        flower: f.flower, light: f.light, paper: f.paper, unlock_at: f.unlock_at, voice_path: f.voice_path
      }).eq('id', p.letterId!);
      setSave(error ? 'error' : 'saved');
    }, 700);
    return () => { if (timer.current) clearTimeout(timer.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [f]);

  useEffect(() => {
    if (!local) return;
    const tm = setTimeout(() => { try { localStorage.setItem(LOCAL_KEY, JSON.stringify({ f, moments, ow })); } catch { /* ignore */ } }, 400);
    return () => clearTimeout(tm);
  }, [local, f, moments, ow]);

  const momentTimers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const persistMoment = useCallback((m: M) => {
    if (local) return;
    clearTimeout(momentTimers.current[m.id]);
    momentTimers.current[m.id] = setTimeout(async () => {
      setSave('saving');
      const row = { position: m.position, title: m.title, text: m.text, photo_path: m.photo_path, photo_x: m.photo_x, photo_y: m.photo_y, photo_zoom: m.photo_zoom, place_name: m.place_name, lat: m.lat, lng: m.lng, song_url: m.song_url };
      if (m.saved) {
        const { error } = await sb.from('moments').update(row).eq('id', m.id);
        setSave(error ? 'error' : 'saved');
      } else {
        const { data, error } = await sb.from('moments').insert({ ...row, letter_id: p.letterId }).select('id').single();
        if (error || !data) { setSave('error'); return; }
        setMoments(list => list.map(x => (x.id === m.id ? { ...x, id: data.id, saved: true } : x)));
        setSave('saved');
      }
    }, 600);
  }, [local, sb, p.letterId]);

  const updateMoment = (id: string, patch: Partial<M>) => {
    setMoments(list => {
      const next = list.map(m => (m.id === id ? { ...m, ...patch } : m));
      const m = next.find(x => x.id === id);
      if (m && m.saved) persistMoment(m);
      return next;
    });
  };
  const addMoment = async (seed?: Partial<M>) => {
    if (moments.length >= tpl.max_moments) return null;
    const m = { ...newMoment(moments.length), ...seed };
    if (local) { setMoments(list => [...list, m]); return m.id; }
    setSave('saving');
    const { data, error } = await sb.from('moments').insert({ letter_id: p.letterId, position: m.position, title: m.title, text: m.text, photo_path: m.photo_path }).select('id').single();
    if (error || !data) { setSave('error'); return null; }
    setMoments(list => [...list, { ...m, id: data.id, saved: true }]);
    setSave('saved');
    return data.id as string;
  };
  const removeMoment = async (id: string) => {
    const m = moments.find(x => x.id === id);
    setMoments(list => list.filter(x => x.id !== id).map((x, i) => ({ ...x, position: i })));
    if (!local && m?.saved) {
      await sb.from('moments').delete().eq('id', id);
      if (m.photo_path) await sb.storage.from('media').remove([m.photo_path]);
    }
  };
  const moveMoment = (id: string, dir: -1 | 1) => {
    const i = moments.findIndex(x => x.id === id), j = i + dir;
    if (j < 0 || j >= moments.length) return;
    const next = [...moments];
    [next[i], next[j]] = [next[j], next[i]];
    const re = next.map((x, k) => ({ ...x, position: k }));
    setMoments(re);
    if (!local) re.forEach(x => { if (x.saved) sb.from('moments').update({ position: x.position }).eq('id', x.id).then(); });
  };

  /* ---------- uploads ---------- */
  const uploadPhoto = async (file: File): Promise<{ path: string; url: string } | null> => {
    if (!p.userId || !p.letterId) { setLoginOpen(true); return null; }
    setSave('saving');
    try {
      const blob = await resizePhoto(file);
      const path = `${p.userId}/${p.letterId}/${crypto.randomUUID()}.jpg`;
      const { error } = await sb.storage.from('media').upload(path, blob, { contentType: 'image/jpeg', upsert: false });
      if (error) throw error;
      setSave('saved');
      return { path, url: URL.createObjectURL(blob) };
    } catch { setSave('error'); return null; }
  };
  const addPhotos = async (files: FileList | null) => {
    if (!files) return;
    if (local) { setLoginOpen(true); return; }
    let room = tpl.max_moments - moments.length;
    for (const file of Array.from(files)) {
      if (room-- <= 0) break;
      const up = await uploadPhoto(file);
      if (!up) continue;
      const id = await addMoment({ photo_path: up.path });
      if (id) setMoments(list => list.map(x => (x.id === id ? { ...x, photoUrl: up.url } : x)));
    }
  };
  const uploadVoice = async (file: File | undefined) => {
    setVoiceErr('');
    if (!file) return;
    if (!p.userId || !p.letterId) { setLoginOpen(true); return; }
    const dur = await audioDuration(file);
    if (!(dur > 0) || dur > 121) { setVoiceErr(d.voiceTooLong); return; }
    if (file.size > 10 * 1024 * 1024) { setVoiceErr(d.voiceTooLong); return; }
    const ext = (file.name.split('.').pop() || 'm4a').toLowerCase().replace(/[^a-z0-9]/g, '');
    const path = `${p.userId}/${p.letterId}/voice-${crypto.randomUUID()}.${ext}`;
    setSave('saving');
    const { error } = await sb.storage.from('media').upload(path, file, { contentType: file.type || 'audio/mp4' });
    if (error) { setSave('error'); return; }
    const old = f.voice_path;
    setF(x => ({ ...x, voice_path: path }));
    setVoiceUrl(URL.createObjectURL(file));
    if (old) sb.storage.from('media').remove([old]).then();
  };

  /* ---------- open-when letters ---------- */
  const owTimers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const updateOw = (id: string, patch: Partial<OW>) => {
    setOw(list => list.map(o => (o.id === id ? { ...o, ...patch } : o)));
    if (local) return;
    clearTimeout(owTimers.current[id]);
    owTimers.current[id] = setTimeout(async () => {
      const o = { ...ow.find(x => x.id === id)!, ...patch };
      setSave('saving');
      const { error } = await sb.from('open_when_letters').update({ title: o.title, body: o.body }).eq('id', id);
      setSave(error ? 'error' : 'saved');
    }, 600);
  };
  const addOw = async () => {
    if (ow.length >= feat.open_when) return;
    if (local) { setOw(list => [...list, { id: tmpId(), saved: false, title: '', body: '' }]); return; }
    const { data } = await sb.from('open_when_letters').insert({ letter_id: p.letterId, position: ow.length }).select('id').single();
    if (data) setOw(list => [...list, { id: data.id, saved: true, title: '', body: '' }]);
  };
  const removeOw = async (id: string) => {
    setOw(list => list.filter(o => o.id !== id));
    if (!local) await sb.from('open_when_letters').delete().eq('id', id);
  };

  /* ---------- password ---------- */
  const savePassword = async (value: string | null) => {
    if (!p.letterId) { setLoginOpen(true); return; }
    const r = await fetch(`/api/letters/${p.letterId}/password`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ password: value }) });
    if (r.ok) { setPwSet(!!value); setPw(''); }
  };

  /* ---------- after sign-in: turn the local draft into a saved one ---------- */
  const promoteLocal = async () => {
    setLoginOpen(false);
    const { data: u } = await sb.auth.getUser();
    if (!u.user) return;
    if (local) {
      const { data, error } = await sb.from('letters').insert({
        template_id: f.template_id, lang: f.lang, recipient_name: f.recipient_name, signature: f.signature, body: f.body, flower: f.flower, light: f.light, paper: f.paper, unlock_at: f.unlock_at
      }).select('id').single();
      if (error || !data) { setSave('error'); return; }
      const ms = moments.slice(0, tpl.max_moments).map((m, i) => ({ letter_id: data.id, position: i, title: m.title, text: m.text, place_name: m.place_name, lat: m.lat, lng: m.lng, song_url: m.song_url }));
      if (ms.length) await sb.from('moments').insert(ms);
      const os = ow.slice(0, feat.open_when).map((o, i) => ({ letter_id: data.id, position: i, title: o.title, body: o.body }));
      if (os.length) await sb.from('open_when_letters').insert(os);
      try { localStorage.removeItem(LOCAL_KEY); } catch { /* ignore */ }
      router.replace(`/create/${data.id}`);
    } else router.refresh();
  };

  const go = (href: string) => (local ? setLoginOpen(true) : router.push(href));

  /* ---------- upgrade ---------- */
  const firstWith = (has: (x: Template) => boolean) => [...p.templates].sort((a, b) => a.sort - b.sort).find(has) ?? null;
  const Locked = ({ has }: { has: (x: Template) => boolean }) => {
    const up = firstWith(has);
    if (!up) return null;
    return (
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-card bg-surface-soft p-4">
        <div>
          <p className="text-small font-semibold">{d.availableIn(templateName(up, p.uiLang))}</p>
          <p className="text-caption text-muted">{d.keepsContent}</p>
        </div>
        {paid ? <p className="text-caption text-muted">{d.lockedPaid}</p> : (
          <button type="button" className="btn-secondary h-11" onClick={() => setF(x => ({ ...x, template_id: up.id }))}>{d.upgradeTo(templateName(up, p.uiLang), money(up.price_mnt))}</button>
        )}
      </div>
    );
  };

  const steps = useMemo(() => ['look', 'write', 'moments', 'extras'], []);

  return (
    <div className="min-h-dvh bg-canvas pb-32">
      <header className="sticky top-0 z-30 border-b border-hairline bg-canvas">
        <div className="mx-auto flex h-16 max-w-[760px] items-center justify-between gap-3 px-6">
          <Link href={local ? '/' : '/letters'} className="btn-text text-small">← Хайрт</Link>
          <p className="text-caption text-muted" role="status" aria-live="polite">
            {local ? '' : save === 'saving' ? d.saving : save === 'error' ? <span className="text-error">{d.saveFailed}</span> : save === 'saved' ? d.savedAll : ''}
          </p>
        </div>
        <nav className="mx-auto flex max-w-[760px] gap-2 overflow-x-auto px-6 pb-3 [scrollbar-width:none]" aria-label="Steps">
          {steps.map(s => <a key={s} href={`#${s}`} className="pill h-9">{d.steps[s]}</a>)}
        </nav>
      </header>

      <main className="mx-auto max-w-[760px] px-6">
        {local && (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-card border border-hairline p-4">
            <p className="text-small">{d.signInToSave}</p>
            <button type="button" className="btn-primary h-11" onClick={() => setLoginOpen(true)}>{d.signIn}</button>
          </div>
        )}

        {/* template */}
        <section className="pt-8">
          <label htmlFor="tpl" className="label">{d.template}</label>
          <select id="tpl" className="field" value={f.template_id} disabled={!!paid} onChange={e => setF(x => ({ ...x, template_id: e.target.value }))}>
            {p.templates.map(x => <option key={x.id} value={x.id}>{templateName(x, p.uiLang)}, {money(x.price_mnt)}</option>)}
          </select>
          {paid && <p className="mt-2 text-caption text-muted">{d.lockedPaid}</p>}
        </section>

        {/* look */}
        <section id="look" className="scroll-mt-32 pt-10">
          <h2 className="text-display-sm font-semibold">{d.steps.look}</h2>
          <Group label={d.flower}>{FLOWERS.map(x => <button key={x} type="button" className="pill" aria-pressed={f.flower === x} onClick={() => setF(v => ({ ...v, flower: x }))}>{d.flowers[x]}</button>)}</Group>
          <Group label={d.light}>{LIGHTS.map(x => <button key={x} type="button" className="pill" aria-pressed={f.light === x} onClick={() => setF(v => ({ ...v, light: x }))}>{d.lights[x]}</button>)}</Group>
          <Group label={d.paper}>{PAPERS.map(x => (
            <button key={x} type="button" aria-pressed={f.paper === x} aria-label={d.papers[x]} title={d.papers[x]} onClick={() => setF(v => ({ ...v, paper: x }))}
              className={`h-11 w-11 rounded-pill border ${f.paper === x ? 'border-2 border-accent' : 'border-hairline'}`} style={{ background: PAPER_HEX[x] }} />
          ))}</Group>
        </section>

        {/* write */}
        <section id="write" className="scroll-mt-32 pt-12">
          <h2 className="text-display-sm font-semibold">{d.steps.write}</h2>
          <Group label={d.letterLang}>{(['mn', 'en'] as Lang[]).map(x => <button key={x} type="button" className="pill" aria-pressed={f.lang === x} onClick={() => setF(v => ({ ...v, lang: x }))}>{x === 'mn' ? 'Монгол' : 'English'}</button>)}</Group>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div><label htmlFor="to" className="label">{d.recipient}</label><input id="to" className="field" maxLength={60} value={f.recipient_name} onChange={e => setF(v => ({ ...v, recipient_name: e.target.value }))} /></div>
            <div><label htmlFor="sig" className="label">{d.signature}</label><input id="sig" className="field" maxLength={60} value={f.signature} onChange={e => setF(v => ({ ...v, signature: e.target.value }))} /></div>
          </div>
          <div className="mt-4">
            <label htmlFor="body" className="label">{d.letter}</label>
            <textarea id="body" className="field-area min-h-[260px] leading-[1.7]" value={f.body} onChange={e => setF(v => ({ ...v, body: e.target.value.slice(0, 12000) }))} aria-describedby="count" />
            <p id="count" className={`mt-2 flex justify-between gap-3 text-caption ${over > 0 ? 'text-error' : 'text-muted'}`} aria-live="polite">
              <span>{over > 0 ? d.overLimit(over) : d.charsN(tpl.max_chars)}</span>
              <span className="font-semibold tabular-nums">{d.charCount(chars, tpl.max_chars)}</span>
            </p>
          </div>
        </section>

        {/* moments */}
        <section id="moments" className="scroll-mt-32 pt-12">
          <h2 className="text-display-sm font-semibold">{d.steps.moments}</h2>
          {tpl.max_moments === 0 ? <Locked has={x => x.max_moments > 0} /> : (
            <>
              <p className="mt-1 text-small text-muted tabular-nums">{moments.length} / {tpl.max_moments}</p>
              {local && <p className="mt-3 text-small">{d.signInToAddPhotos}</p>}
              <ol className="mt-4 flex flex-col gap-4">
                {moments.map((m, i) => (
                  <MomentEditor key={m.id} m={m} i={i} n={moments.length} feat={feat} lang={p.uiLang}
                    onChange={patch => updateMoment(m.id, patch)} onRemove={() => removeMoment(m.id)} onMove={dir => moveMoment(m.id, dir)}
                    onPhoto={async file => { const up = await uploadPhoto(file); if (up) { const old = m.photo_path; updateMoment(m.id, { photo_path: up.path, photoUrl: up.url, photo_x: 50, photo_y: 50, photo_zoom: 1 }); if (old) sb.storage.from('media').remove([old]).then(); } }}
                    onRemovePhoto={() => { const old = m.photo_path; updateMoment(m.id, { photo_path: null, photoUrl: null }); if (old) sb.storage.from('media').remove([old]).then(); }}
                    lockedPlace={!feat.place ? <Locked has={x => x.features.place} /> : null}
                    lockedSong={!feat.song ? <Locked has={x => x.features.song} /> : null}
                  />
                ))}
              </ol>
              {moments.length < tpl.max_moments && (
                <div className="mt-4 flex flex-wrap gap-3">
                  <button type="button" className="btn-secondary" onClick={() => addMoment()}>{d.addMoment}</button>
                  {feat.photos && (
                    <label className="btn-secondary cursor-pointer">
                      {d.uploadPhotos}
                      <input type="file" accept="image/*" multiple className="sr-only" onChange={e => { addPhotos(e.target.files); e.target.value = ''; }} />
                    </label>
                  )}
                </div>
              )}
              {tpl.max_moments < 12 && <Locked has={x => x.max_moments > tpl.max_moments} />}
            </>
          )}
        </section>

        {/* extras */}
        <section id="extras" className="scroll-mt-32 pt-12">
          <h2 className="text-display-sm font-semibold">{d.steps.extras}</h2>

          <h3 className="mt-6 text-title font-semibold">{d.password}</h3>
          {feat.password ? (
            <div className="mt-2">
              <p className="text-small text-muted">{d.passwordHint}</p>
              {pwSet ? (
                <div className="mt-3 flex flex-wrap items-center gap-3"><p className="text-small font-semibold">{d.passwordSet}</p><button type="button" className="btn-text text-small" onClick={() => savePassword(null)}>{d.removePassword}</button></div>
              ) : (
                <form className="mt-3 flex flex-wrap gap-3" onSubmit={e => { e.preventDefault(); if (pw.length >= 4) savePassword(pw); }}>
                  <label htmlFor="pw" className="sr-only">{d.password}</label>
                  <input id="pw" type="text" autoComplete="off" className="field max-w-[260px]" minLength={4} maxLength={64} value={pw} onChange={e => setPw(e.target.value)} />
                  <button type="submit" className="btn-secondary" disabled={pw.length < 4}>{d.setPassword}</button>
                </form>
              )}
            </div>
          ) : <Locked has={x => x.features.password} />}

          <h3 className="mt-8 text-title font-semibold">{d.unlockAt}</h3>
          {feat.countdown ? (
            <div className="mt-2">
              <p className="text-small text-muted">{d.unlockHint}</p>
              <label htmlFor="unlock" className="sr-only">{d.unlockAt}</label>
              <input id="unlock" type="date" className="field mt-3 max-w-[260px]" min={new Date().toISOString().slice(0, 10)}
                value={f.unlock_at ? toLocalDate(f.unlock_at) : ''} onChange={e => setF(v => ({ ...v, unlock_at: e.target.value ? new Date(e.target.value + 'T00:00:00').toISOString() : null }))} />
            </div>
          ) : <Locked has={x => x.features.countdown} />}

          <h3 className="mt-8 text-title font-semibold">{d.voice}</h3>
          {feat.voice ? (
            <div className="mt-2">
              <p className="text-small text-muted">{d.voiceHint}</p>
              {voiceUrl && <audio className="mt-3 w-full" controls preload="none" src={voiceUrl} />}
              <label className="btn-secondary mt-3 cursor-pointer">{d.addVoice}<input type="file" accept="audio/*" className="sr-only" onChange={e => { uploadVoice(e.target.files?.[0]); e.target.value = ''; }} /></label>
              {voiceErr && <p className="mt-2 text-small text-error" role="alert">{voiceErr}</p>}
            </div>
          ) : <Locked has={x => x.features.voice} />}

          <h3 className="mt-8 text-title font-semibold">{d.openWhen}</h3>
          {feat.open_when > 0 ? (
            <div className="mt-3 flex flex-col gap-4">
              {ow.map(o => (
                <div key={o.id} className="card p-4">
                  <label className="label" htmlFor={'owt' + o.id}>{d.momentTitle}</label>
                  <input id={'owt' + o.id} className="field" maxLength={80} placeholder={d.openWhenPh} value={o.title} onChange={e => updateOw(o.id, { title: e.target.value })} />
                  <label className="label mt-3" htmlFor={'owb' + o.id}>{d.letter}</label>
                  <textarea id={'owb' + o.id} className="field-area min-h-[120px]" maxLength={2000} value={o.body} onChange={e => updateOw(o.id, { body: e.target.value })} />
                  <button type="button" className="btn-text mt-2 text-small" onClick={() => removeOw(o.id)}>{d.remove}</button>
                </div>
              ))}
              {ow.length < feat.open_when && <button type="button" className="btn-secondary self-start" onClick={addOw}>{d.addOpenWhen}</button>}
            </div>
          ) : <Locked has={x => x.features.open_when > 0} />}
        </section>
      </main>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-hairline bg-canvas">
        <div className="mx-auto flex max-w-[760px] items-center justify-between gap-3 px-6 py-3">
          <button type="button" className="btn-secondary" onClick={() => go(`/create/${p.letterId}/preview`)}>{d.previewLetter}</button>
          <button type="button" className="btn-primary" disabled={over > 0} onClick={() => go(paid ? '/letters' : `/checkout/${p.letterId}`)}>{paid ? d.myLetters : d.continueToPay}</button>
        </div>
      </div>

      {loginOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-labelledby="login-h">
          <div className="absolute inset-0 bg-black/50" onClick={() => setLoginOpen(false)} />
          <div className="relative w-full max-w-[440px] rounded-t-panel bg-canvas p-6 shadow-float sm:rounded-panel">
            <div className="flex items-center justify-between"><h2 id="login-h" className="text-display-sm font-semibold">{d.loginTitle}</h2>
              <button type="button" className="btn-text" onClick={() => setLoginOpen(false)} aria-label="Close">✕</button></div>
            <p className="mt-1 mb-6 text-small text-muted">{d.loginSub}</p>
            <OtpLogin lang={p.uiLang} next={`/create/new?t=${tpl.slug}`} onDone={promoteLocal} />
          </div>
        </div>
      )}
    </div>
  );
}

function toLocalDate(iso: string) {
  const dt = new Date(iso);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

function Group({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <fieldset className="mt-6">
      <legend className="label">{label}</legend>
      <div className="flex flex-wrap gap-2">{children}</div>
    </fieldset>
  );
}

function MomentEditor({ m, i, n, feat, lang, onChange, onRemove, onMove, onPhoto, onRemovePhoto, lockedPlace, lockedSong }: {
  m: M; i: number; n: number; feat: Features; lang: Lang;
  onChange: (p: Partial<M>) => void; onRemove: () => void; onMove: (d: -1 | 1) => void;
  onPhoto: (f: File) => void; onRemovePhoto: () => void; lockedPlace: React.ReactNode; lockedSong: React.ReactNode;
}) {
  const d = t(lang);
  const [songDraft, setSongDraft] = useState(m.song_url ?? '');
  const songOk = !songDraft || !!songEmbed(songDraft);
  return (
    <li className="card p-4 sm:p-6">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-title font-semibold">{d.moment} {i + 1}</h3>
        <div className="flex gap-1">
          <button type="button" className="btn-text text-small px-2" disabled={i === 0} onClick={() => onMove(-1)} aria-label={d.moveUp}>↑</button>
          <button type="button" className="btn-text text-small px-2" disabled={i === n - 1} onClick={() => onMove(1)} aria-label={d.moveDown}>↓</button>
          <button type="button" className="btn-text text-small px-2" onClick={onRemove}>{d.remove}</button>
        </div>
      </div>
      <label className="label mt-4" htmlFor={'mt' + m.id}>{d.momentTitle}</label>
      <input id={'mt' + m.id} className="field" maxLength={80} value={m.title} onChange={e => onChange({ title: e.target.value })} />
      <label className="label mt-4" htmlFor={'mx' + m.id}>{d.momentText}</label>
      <textarea id={'mx' + m.id} className="field-area min-h-[110px]" maxLength={800} value={m.text} onChange={e => onChange({ text: e.target.value })} />

      {feat.photos && (
        <div className="mt-4">
          <p className="label">{d.photo}</p>
          {m.photoUrl ? (
            <>
              <div className="relative aspect-[4/3] w-full max-w-[420px] overflow-hidden rounded-btn bg-surface-soft">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={m.photoUrl} alt="" className="h-full w-full object-cover" style={{ objectPosition: `${m.photo_x}% ${m.photo_y}%`, transform: `scale(${m.photo_zoom})`, transformOrigin: `${m.photo_x}% ${m.photo_y}%` }} />
              </div>
              <fieldset className="mt-3 grid max-w-[420px] gap-2">
                <legend className="text-small font-semibold">{d.reframe}</legend>
                <Range label={d.posX} min={0} max={100} step={1} value={m.photo_x} onChange={v => onChange({ photo_x: v })} />
                <Range label={d.posY} min={0} max={100} step={1} value={m.photo_y} onChange={v => onChange({ photo_y: v })} />
                <Range label={d.zoom} min={1} max={3} step={0.05} value={m.photo_zoom} onChange={v => onChange({ photo_zoom: v })} />
              </fieldset>
              <div className="mt-2 flex gap-3">
                <label className="btn-text cursor-pointer text-small">{d.changePhoto}<input type="file" accept="image/*" className="sr-only" onChange={e => { const f0 = e.target.files?.[0]; if (f0) onPhoto(f0); e.target.value = ''; }} /></label>
                <button type="button" className="btn-text text-small" onClick={onRemovePhoto}>{d.removePhoto}</button>
              </div>
            </>
          ) : (
            <label className="btn-secondary cursor-pointer">{d.addPhoto}<input type="file" accept="image/*" className="sr-only" onChange={e => { const f0 = e.target.files?.[0]; if (f0) onPhoto(f0); e.target.value = ''; }} /></label>
          )}
        </div>
      )}

      <div className="mt-5">
        <p className="label">{d.place}</p>
        {feat.place ? (
          <>
            <label htmlFor={'mp' + m.id} className="sr-only">{d.placeName}</label>
            <input id={'mp' + m.id} className="field" maxLength={120} placeholder={d.placeName} value={m.place_name ?? ''} onChange={e => onChange({ place_name: e.target.value || null })} />
            <p className="mt-2 text-caption text-muted">{d.pinHint}</p>
            <div className="mt-2"><MapView lat={m.lat} lng={m.lng} height={220} onPick={(lat, lng) => onChange({ lat, lng })} /></div>
            {m.lat != null && <button type="button" className="btn-text mt-1 text-small" onClick={() => onChange({ lat: null, lng: null })}>{d.clearPin}</button>}
          </>
        ) : lockedPlace}
      </div>

      <div className="mt-5">
        <p className="label">{d.song}</p>
        {feat.song ? (
          <>
            <label htmlFor={'ms' + m.id} className="sr-only">{d.song}</label>
            <input id={'ms' + m.id} className="field" inputMode="url" placeholder="https://open.spotify.com/track/…" value={songDraft}
              onChange={e => { const v = e.target.value; setSongDraft(v); if (!v) onChange({ song_url: null }); else if (songEmbed(v)) onChange({ song_url: v.trim() }); }} aria-describedby={'msh' + m.id} />
            <p id={'msh' + m.id} className={`mt-2 text-caption ${songOk ? 'text-muted' : 'text-error'}`}>{songOk ? d.songHint : d.songBad}</p>
          </>
        ) : lockedSong}
      </div>
    </li>
  );
}

function Range({ label, min, max, step, value, onChange }: { label: string; min: number; max: number; step: number; value: number; onChange: (v: number) => void }) {
  return (
    <label className="grid grid-cols-[110px_1fr] items-center gap-3 text-small">
      <span>{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={e => onChange(+e.target.value)} className="h-11 accent-[#222]" />
    </label>
  );
}
