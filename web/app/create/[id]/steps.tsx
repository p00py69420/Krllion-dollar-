'use client';
import dynamic from 'next/dynamic';
import Image from 'next/image';
import { useEffect, useState } from 'react';
import type { DraftContent, Lang, Moment } from '@/lib/types';
import { FLOWERS, LIGHTS, PAPERS, PAPER_HEX, TABLES } from '@/lib/types';
import type { Dict } from '@/lib/i18n';
import { LIMITS } from '@/lib/product';
import { TRACKS } from '@/lib/music';
import { DateTimePicker } from '@/components/DateTimePicker';
import { songEmbed } from '@/lib/song';
import { resizePhoto, audioDuration } from '@/lib/media';
import { api, uploadSigned } from '@/lib/client';
import { FLOWER_IMAGES } from '@/lib/assets';
import { Choice } from '@/components/shop/Demo';
import type { Draft, StepProps } from './editor-types';

const MapView = dynamic(() => import('@/components/letter/MapView').then(m => m.MapView), { ssr: false, loading: () => <div className="h-[200px] rounded-btn bg-surface-strong" /> });
const rid = () => Math.random().toString(36).slice(2, 10);
const EXT = (f: File) => (f.name.split('.').pop() || '').toLowerCase();


export function LookStep({ d, c, edit }: StepProps) {
  return (
    <div className="grid gap-8">
      <fieldset>
        <legend className="label">{d.flower}</legend>
        <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
          {FLOWERS.map(f => (
            <button key={f} type="button" aria-pressed={c.flower === f} onClick={() => edit({ flower: f })}
              className={`rounded-card border p-2 text-small font-medium ${c.flower === f ? 'border-2 border-accent' : 'border-hairline'}`}>
              <span className="block h-20 bg-surface-soft rounded-btn overflow-hidden"><Image src={FLOWER_IMAGES[f][0]} alt="" width={160} height={160} sizes="80px" className="mx-auto h-full w-auto object-contain" /></span>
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

export function LetterStep({ d, c, edit }: StepProps) {
  const n = [...c.body].length;
  const over = n - LIMITS.chars;
  return (
    <div className="grid gap-6">
      <div><label className="label" htmlFor="rc">{d.recipient}</label><input id="rc" className="field" value={c.recipient} placeholder={d.recipientPh} maxLength={60} onChange={e => edit({ recipient: e.target.value })} /></div>
      <div>
        <label className="label" htmlFor="bd">{d.letter}</label>
        <textarea id="bd" className="field-area min-h-[320px] font-[family-name:var(--font-lora)] leading-relaxed" value={c.body} onChange={e => edit({ body: e.target.value })} aria-describedby="cnt" />
        <p id="cnt" className={`mt-1 text-small ${over > 0 ? 'text-error font-semibold' : 'text-muted'}`} aria-live="polite">{d.charCount(n, LIMITS.chars)}{over > 0 ? ` · ${d.overLimit(over)}` : ''}</p>
      </div>
      <div><label className="label" htmlFor="sg">{d.signature}</label><input id="sg" className="field" value={c.signature} placeholder={d.signaturePh} maxLength={60} onChange={e => edit({ signature: e.target.value })} /></div>
    </div>
  );
}

export function MomentsStep({ d, c, edit, lang, id, editKey, urls, setUrls }: StepProps & { id: string; editKey: string; urls: Record<string, string>; setUrls: (f: (u: Record<string, string>) => Record<string, string>) => void }) {
  const max = LIMITS.moments;
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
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
    const room = max - c.moments.length;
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
      <p className="text-small text-muted">{d.momentsN(max)} · {c.moments.length}/{max}</p>
      {c.moments.map((m, i) => (
        <div key={m.id} className={`card p-4 ${i >= max ? 'opacity-50' : ''}`}>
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
            <DateTimePicker mode="date" lang={lang} label={d.date} value={m.date || null} onChange={v => setM(i, { date: v ?? '' })} />
            <PhotoField d={d} m={m} url={m.photo ? urls[m.photo.path] : undefined} onFile={async file => { setErr(''); const p = await upload(file); if (p) setM(i, { photo: { path: p, x: 50, y: 50, zoom: 1 } }); else setErr(d.uploadFailed); }} onChange={photo => setM(i, { photo })} />
            <PlaceField d={d} m={m} onChange={place => setM(i, { place })} />
            <SongField d={d} m={m} onChange={song => setM(i, { song })} />
          </div>
        </div>
      ))}
      {err && <p className="text-small text-error" role="alert">{err}</p>}
      {c.moments.length < max && (
        <div className="flex flex-wrap gap-3">
          <button type="button" className="btn-secondary" onClick={() => edit({ moments: [...c.moments, blank()] })}>{d.addMoment}</button>
          <label className="btn-secondary cursor-pointer">
            {busy ? d.uploading : d.uploadPhotos}
            <input type="file" accept="image/*" multiple className="sr-only" disabled={busy} onChange={e => { if (e.target.files?.length) many(e.target.files); e.target.value = ''; }} />
          </label>
        </div>
      )}
      <p className="text-caption text-muted">{d.uploadPhotosHint}</p>
    </div>
  );
}

export function PhotoField({ d, m, url, onFile, onChange }: { d: Dict; m: Moment; url?: string; onFile: (f: File) => Promise<void>; onChange: (p: Moment['photo']) => void }) {
  const [busy, setBusy] = useState(false);
  const p = m.photo;
  return (
    <div>
      {p && url ? (
        <div className="grid gap-3 sm:grid-cols-[160px_1fr] items-start">
          {/* eslint-disable-next-line @next/next/no-img-element -- private or generated image: must not go through the shared image optimizer cache */}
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

export function PlaceField({ d, m, onChange }: { d: Dict; m: Moment; onChange: (p: Moment['place']) => void }) {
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

export function SongField({ d, m, onChange }: { d: Dict; m: Moment; onChange: (s: string) => void }) {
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

/** A collapsible group of optional extras, so the step stays short. */
function Group({ title, on, children }: { title: string; on: number; children: React.ReactNode }) {
  return (
    <details className="card group" open={on > 0}>
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-title font-semibold">
        <span>{title}</span>
        <span className="flex items-center gap-2 text-small font-normal text-muted">{on > 0 && <span className="rounded-pill bg-surface-strong px-2 py-0.5">{on}</span>}<span aria-hidden="true" className="transition-transform group-open:rotate-180">⌄</span></span>
      </summary>
      <div className="grid gap-5 border-t border-hairline-soft p-4">{children}</div>
    </details>
  );
}

/** On/off switch with a label; the fields appear only when it's on. */
function Toggle({ label, on, onChange, children }: { label: string; on: boolean; onChange: (v: boolean) => void; children?: React.ReactNode }) {
  return (
    <div className="grid gap-3">
      <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3">
        <span className="text-body font-medium">{label}</span>
        <input type="checkbox" role="switch" className="peer sr-only" checked={on} onChange={e => onChange(e.target.checked)} />
        <span aria-hidden="true" className="relative h-7 w-12 shrink-0 rounded-pill bg-hairline transition-colors peer-checked:bg-ink peer-focus-visible:outline peer-focus-visible:outline-2 after:absolute after:left-1 after:top-1 after:h-5 after:w-5 after:rounded-pill after:bg-white after:transition-transform peer-checked:after:translate-x-5" />
      </label>
      {on && children}
    </div>
  );
}

/** Built-in soft tracks (listen before choosing) or a Spotify / YouTube link. */
function MusicField({ d, c, edit, lang }: { d: Dict; c: DraftContent; edit: (p: Partial<DraftContent>) => void; lang: Lang }) {
  const [playing, setPlaying] = useState<string | null>(null);
  const [audio] = useState(() => (typeof Audio !== 'undefined' ? new Audio() : null));
  const [link, setLink] = useState(c.music.spotify);
  const bad = link.trim() !== '' && !songEmbed(link);
  useEffect(() => () => { audio?.pause(); }, [audio]);
  const listen = (id: string) => {
    if (!audio) return;
    if (playing === id) { audio.pause(); setPlaying(null); return; }
    audio.src = `/music/${id}.mp3`; audio.currentTime = 0;
    audio.play().then(() => setPlaying(id), () => setPlaying(null));
  };
  return (
    <div className="grid gap-3">
      <p className="text-small text-muted">{d.musicHint}</p>
      <ul className="grid gap-2">
        {[{ id: '', title: d.musicNone, mood: '' }, ...TRACKS.map(t => ({ id: t.id, title: t.title, mood: lang === 'en' ? t.mood_en : t.mood_mn }))].map(t => (
          <li key={t.id || 'none'} className={`flex items-center gap-2 rounded-btn border p-2 ${c.music.track === t.id ? 'border-2 border-accent' : 'border-hairline'}`}>
            <button type="button" className="min-h-11 flex-1 text-left" aria-pressed={c.music.track === t.id} onClick={() => edit({ music: { ...c.music, track: t.id } })}>
              <span className="block text-small font-semibold">{t.title}</span>
              {t.mood && <span className="block text-caption text-muted">{t.mood}</span>}
            </button>
            {t.id && <button type="button" className="btn-text h-11 text-small" aria-label={`${playing === t.id ? d.musicStop : d.musicListen}: ${t.title}`} onClick={() => listen(t.id)}>{playing === t.id ? '■' : '▶'}</button>}
          </li>
        ))}
      </ul>
      <div>
        <label className="label" htmlFor="msp">{d.musicSpotify}</label>
        <input id="msp" className="field" inputMode="url" placeholder="https://open.spotify.com/track/…" value={link} aria-invalid={bad}
          onChange={e => { setLink(e.target.value); if (!e.target.value.trim() || songEmbed(e.target.value)) edit({ music: { ...c.music, spotify: e.target.value.trim() } }); }} />
        {bad && <p className="mt-1 text-caption text-error">{d.songBad}</p>}
      </div>
    </div>
  );
}

/** Optional extras, all included: grouped and collapsed. Fields are saved as soon as they change. */
export function Extras({ d, c, edit, lang, id, editKey, draft, urls, setUrls }: StepProps & { id: string; editKey: string; draft: Draft; urls: Record<string, string>; setUrls: (f: (u: Record<string, string>) => Record<string, string>) => void }) {
  const [pw, setPw] = useState('');
  const [hasPw, setHasPw] = useState(draft.hasPassword);
  const [pwOn, setPwOn] = useState(draft.hasPassword);
  const [unlock, setUnlock] = useState<string | null>(draft.unlockAt);
  const [cdOn, setCdOn] = useState(!!draft.unlockAt);
  const [voice, setVoice] = useState(draft.voicePath);
  const [voiceOn, setVoiceOn] = useState(!!draft.voicePath);
  const [owOn, setOwOn] = useState(c.openWhen.length > 0);
  const [msg, setMsg] = useState('');
  const put = (json: Record<string, unknown>) => api(`/api/drafts/${id}`, { method: 'PUT', editKey, json });
  const setUnlockAt = async (v: string | null) => {
    setUnlock(v); setMsg('');
    if (v && Date.parse(v) < Date.now()) { setMsg(d.unlockPast); return; }
    const r = await put({ unlockAt: v });
    if (!r.ok) setMsg(d.saveFailed);
  };
  const removePassword = async () => { const r = await api(`/api/drafts/${id}/password`, { method: 'POST', editKey, json: { password: '' } }); if (r.ok) setHasPw(false); };

  return (
    <section className="grid gap-4" aria-labelledby="ex-h">
      <div>
        <h2 id="ex-h" className="text-display-sm font-semibold">{d.extrasTitle}</h2>
        <p className="text-small text-muted">{d.extrasHint}</p>
      </div>

      <Group title={d.groupPrivacy} on={(hasPw ? 1 : 0) + (unlock ? 1 : 0)}>
        <Toggle label={d.passwordOn} on={pwOn} onChange={v => { setPwOn(v); if (!v && hasPw) removePassword(); }}>
          <p className="text-small text-muted">{hasPw ? d.passwordSet : d.passwordHint}</p>
          <div className="flex gap-2">
            <input className="field h-12" type="text" autoComplete="off" value={pw} onChange={e => setPw(e.target.value)} aria-label={d.password} minLength={6} />
            <button type="button" className="btn-secondary h-12 shrink-0" disabled={pw.length < 6} onClick={async () => { const r = await api(`/api/drafts/${id}/password`, { method: 'POST', editKey, json: { password: pw } }); if (r.ok) { setHasPw(true); setPw(''); } else setMsg(d.saveFailed); }}>{d.setPassword}</button>
          </div>
        </Toggle>
        <Toggle label={d.countdownOn} on={cdOn} onChange={v => { setCdOn(v); if (!v && unlock) setUnlockAt(null); }}>
          <DateTimePicker lang={lang} noPast label={d.unlockAt} hint={d.unlockHint} value={unlock} onChange={setUnlockAt} />
        </Toggle>
      </Group>

      <Group title={d.groupSound} on={(c.music.track || c.music.spotify ? 1 : 0) + (voice ? 1 : 0)}>
        <div><p className="text-body font-medium">{d.musicTitle}</p><div className="mt-2"><MusicField d={d} c={c} edit={edit} lang={lang} /></div></div>
        <Toggle label={d.voiceOn} on={voiceOn} onChange={async v => { setVoiceOn(v); if (!v && voice) { await put({ voicePath: null }); setVoice(null); } }}>
          <p className="text-small text-muted">{d.voiceHint}</p>
          {voice && urls[voice] && <audio className="w-full" controls src={urls[voice]} />}
          <label className="btn-secondary h-11 w-fit cursor-pointer">{voice ? d.changeVoice : d.addVoice}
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
        </Toggle>
      </Group>

      <Group title={d.groupMore} on={c.openWhen.length + (c.extras.dayNight ? 1 : 0)}>
        <Toggle label={d.openWhenOn} on={owOn} onChange={v => { setOwOn(v); if (!v) edit({ openWhen: [] }); }}>
          {c.openWhen.map((o, i) => (
            <div key={o.id} className="grid gap-2 border-t border-hairline-soft pt-3">
              <input className="field" placeholder={d.openWhenPh} value={o.title} maxLength={80} onChange={e => edit({ openWhen: c.openWhen.map((x, k) => (k === i ? { ...x, title: e.target.value } : x)) })} />
              <textarea className="field-area min-h-[110px]" value={o.body} maxLength={2000} aria-label={o.title || d.openWhen} onChange={e => edit({ openWhen: c.openWhen.map((x, k) => (k === i ? { ...x, body: e.target.value } : x)) })} />
              <button type="button" className="btn-text text-small w-fit text-error" onClick={() => edit({ openWhen: c.openWhen.filter((_, k) => k !== i) })}>{d.remove}</button>
            </div>
          ))}
          {c.openWhen.length < LIMITS.openWhen && <button type="button" className="btn-secondary w-fit" onClick={() => edit({ openWhen: [...c.openWhen, { id: rid(), title: '', body: '' }] })}>{d.addOpenWhen} ({c.openWhen.length}/{LIMITS.openWhen})</button>}
        </Toggle>
        <Toggle label={d.replyToggle} on={c.extras.reply} onChange={v => edit({ extras: { ...c.extras, reply: v } })} />
        <Toggle label={d.dayNightToggle} on={c.extras.dayNight} onChange={v => edit({ extras: { ...c.extras, dayNight: v } })} />
      </Group>

      {msg && <p className="text-small text-error" role="alert">{msg}</p>}
    </section>
  );
}
