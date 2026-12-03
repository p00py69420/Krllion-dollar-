'use client';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { createPortal } from 'react-dom';
import gsap from 'gsap';
import type { Flower, LetterView, MomentView } from '@/lib/types';
import { PAPER_HEX } from '@/lib/types';
import { letterText, type LetterText } from '@/lib/i18n';
import { songEmbed } from '@/lib/song';
import { FLOWER_IMAGES, TABLE_IMAGES } from '@/lib/assets';

const MapView = dynamic(() => import('./MapView').then(m => m.MapView), { ssr: false, loading: () => <div className="hl-map" style={{ height: 180 }} /> });

export type LetterMode = 'live' | 'preview' | 'demo';
type Props = {
  view: LetterView;
  mode: LetterMode;
  onReply?: (body: string) => Promise<boolean>;
  /** remembers "already opened" for this link in sessionStorage */
  storageKey?: string;
  /** inside a frame on the shop page */
  compact?: boolean;
};

export function useReducedMotion() {
  const [r, setR] = useState(false);
  useEffect(() => {
    const q = matchMedia('(prefers-reduced-motion: reduce)');
    setR(q.matches);
    const f = () => setR(q.matches);
    q.addEventListener('change', f);
    return () => q.removeEventListener('change', f);
  }, []);
  return r;
}

/** Wait for the table and flowers (max 4 s) so the scene appears whole, not piece by piece. */
function usePreload(urls: string[]) {
  const [ready, setReady] = useState(false);
  const key = urls.join('|');
  useEffect(() => {
    let done = false;
    const finish = () => { if (!done) { done = true; setReady(true); } };
    const t = setTimeout(finish, 4000);
    Promise.all(key.split('|').filter(Boolean).map(u => new Promise<void>(res => { const i = new Image(); i.onload = i.onerror = () => res(); i.src = u; }))).then(finish);
    return () => { clearTimeout(t); done = true; };
  }, [key]);
  return ready;
}

const COMPANION: Record<Flower, Flower> = { rose: 'lavender', peony: 'lavender', tulip: 'lavender', lily: 'lavender', lavender: 'rose' };
const PETAL_COLORS: Record<Flower, string[]> = {
  rose: ['#B4243B', '#D94B62', '#E98A9A'], lily: ['#F0A35E', '#F6C493', '#FFE3C4'], peony: ['#E68AA2', '#F6C3D0', '#FBE1E8'],
  tulip: ['#D8402F', '#F07A62', '#F7B6A6'], lavender: ['#8C6BC0', '#B9A1E0', '#DCCFF2']
};

export function Letter({ view, mode, onReply, storageKey, compact }: Props) {
  const T = letterText[view.lang] ?? letterText.mn;
  const reduce = useReducedMotion();
  const table = TABLE_IMAGES[view.table];
  const main = FLOWER_IMAGES[view.flower] ?? [];
  const extra = FLOWER_IMAGES[COMPANION[view.flower]] ?? [];
  const ready = usePreload([table, ...main, ...extra.slice(0, 1)]);
  const [phase, setPhase] = useState<'sealed' | 'opening' | 'open'>('sealed');
  const [seen, setSeen] = useState<string[]>([]);
  const [active, setActive] = useState<{ i: number; from: DOMRect | null; rot: number } | null>(null);
  const [ow, setOw] = useState<number | null>(null);
  const root = useRef<HTMLDivElement>(null);

  // Reduced motion: straight to the open letter.
  useEffect(() => { if (reduce) setPhase('open'); }, [reduce]);
  useEffect(() => {
    if (!storageKey) return;
    try { if (sessionStorage.getItem('hl-open-' + storageKey)) setPhase('open'); } catch { /* storage off */ }
  }, [storageKey]);
  useEffect(() => {
    if (storageKey && phase === 'open') try { sessionStorage.setItem('hl-open-' + storageKey, '1'); } catch { /* ignore */ }
  }, [storageKey, phase]);

  const open = useCallback(() => {
    if (phase !== 'sealed') return;
    const el = root.current;
    if (reduce || !el) { setPhase('open'); return; }
    setPhase('opening');
    const q = gsap.utils.selector(el);
    const tl = gsap.timeline({ onComplete: () => setPhase('open') });
    tl.to(q('.hl-crack'), { strokeDashoffset: 0, duration: 0.32, ease: 'power1.in' })
      .to(q('.hl-seal-l'), { x: -30, y: 26, rotation: -32, opacity: 0, duration: 0.55, ease: 'power2.in' }, '+=0.08')
      .to(q('.hl-seal-r'), { x: 30, y: 30, rotation: 26, opacity: 0, duration: 0.55, ease: 'power2.in' }, '<')
      .to(q('.hl-env-flap'), { rotateX: 180, duration: 0.5, ease: 'power2.inOut' }, '-=0.25')
      .set(q('.hl-env-flap'), { zIndex: 0 })
      .to(q('.hl-env-sheet'), { yPercent: -58, duration: 0.6, ease: 'power2.out' })
      .to(q('.hl-env-wrap'), { opacity: 0, y: 24, scale: 0.97, duration: 0.4, ease: 'power1.in' }, '+=0.1');
  }, [phase, reduce]);

  // The letter unfolds from the envelope, then the moments are set down on the table.
  useLayoutEffect(() => {
    if (phase !== 'open' || reduce || !root.current) return;
    const q = gsap.utils.selector(root.current);
    const ctx = gsap.context(() => {
      gsap.from(q('.hl-letter'), { opacity: 0, rotateX: -72, scaleY: 0.35, y: -30, transformOrigin: '50% 0%', duration: 0.95, ease: 'power3.out' });
      gsap.from(q('.hl-card'), { opacity: 0, y: 40, rotation: '+=10', duration: 0.6, ease: 'back.out(1.4)', stagger: 0.07, delay: 0.55 });
      gsap.from(q('.hl-after'), { opacity: 0, y: 16, duration: 0.5, delay: 0.9, stagger: 0.1 });
    }, root);
    return () => ctx.revert();
  }, [phase, reduce]);

  const n = view.moments.length;
  // Heirloom: day turns to night as moments are opened.
  const night = view.features.day_night ? (phase === 'open' ? (n ? 0.15 + 0.85 * (seen.length / n) : 1) : 0) : 0;
  const candle = view.light === 'candle' || (view.features.day_night && night > 0.45);

  const openMoment = (i: number, el: HTMLElement, rot: number) => {
    const m = view.moments[i];
    if (!seen.includes(m.id)) setSeen([...seen, m.id]);
    if (reduce) { setActive({ i, from: null, rot: 0 }); return; }
    gsap.to(el, { y: -14, scale: 1.06, boxShadow: '0 30px 40px -18px rgba(0,0,0,.55)', duration: 0.22, ease: 'power2.out', onComplete: () => {
      setActive({ i, from: el.getBoundingClientRect(), rot });
      gsap.to(el, { y: 0, scale: 1, boxShadow: '', duration: 0.3, delay: 0.2, clearProps: 'boxShadow,transform' });
    } });
  };

  const cls = `hl hl-${view.light} hl-tb-${view.table} hl-t-${view.slug}${compact ? ' hl-compact' : ''}${ready ? ' is-ready' : ''}${candle ? ' hl-lit' : ''}`;
  return (
    <div ref={root} className={cls} lang={view.lang} style={{ ['--paper' as string]: PAPER_HEX[view.paper], ['--night' as string]: night }}>
      <div className="hl-table" style={{ backgroundImage: `url(${table})` }} aria-hidden="true" />
      <div className="hl-light" aria-hidden="true" />
      {view.features.day_night && <div className="hl-night" aria-hidden="true" />}
      <Bouquet images={main} extra={extra} className="hl-bq hl-bq-a" seed={1} />
      <Bouquet images={main} extra={extra} className="hl-bq hl-bq-b" seed={2} />
      {candle && <Candle />}
      {view.features.petals && !reduce && phase !== 'sealed' && <Petals colors={PETAL_COLORS[view.flower]} />}
      {view.features.butterflies && !reduce && ready && <Butterflies />}
      {mode === 'preview' && <div className="hl-ribbon" aria-hidden="true">{T.preview}</div>}
      {!ready && <p className="hl-loading" role="status">{T.loading}</p>}

      <div className="hl-stage">
        {phase !== 'open' ? (
          <Envelope view={view} T={T} busy={phase === 'opening'} onOpen={open} />
        ) : (
          <>
            <article className="hl-letter" aria-label={view.recipient}>
              <Corners />
              <p className="hl-dear">{view.recipient}{view.recipient ? ',' : ''}</p>
              <div className="hl-body">
                {view.body.trim().split(/\n\s*\n/).map((p, i) => (
                  <p key={i}>{p.split('\n').map((l, k, a) => (<span key={k}>{l}{k < a.length - 1 && <br />}</span>))}</p>
                ))}
              </div>
              <p className="hl-sign">{view.signature}</p>
            </article>

            <div className="hl-after hl-tools">
              <ReadAloud view={view} />
              {view.voiceUrl && <Voice src={view.voiceUrl} T={T} />}
            </div>

            {n > 0 && (
              <section className="hl-moments" aria-label={T.moments}>
                <p className="hl-hint hl-after">{T.tapMoment}</p>
                <ul className="hl-desk">
                  {view.moments.map((m, i) => {
                    const rot = ((i * 37) % 13) - 6;
                    return (
                      <li key={m.id} className="hl-card-slot" style={{ ['--r' as string]: rot + 'deg', ['--dy' as string]: ((i * 23) % 17) - 8 + 'px' }}>
                        <button type="button" className={`hl-card${seen.includes(m.id) ? ' is-seen' : ''}`} onClick={e => openMoment(i, e.currentTarget, rot)} aria-label={m.title || `${T.moments} ${i + 1}`}>
                          {m.photoUrl ? <span className="hl-card-photo"><img src={m.photoUrl} alt="" loading="lazy" style={photoStyle(m)} /></span> : <span className="hl-card-blank" aria-hidden="true">{i + 1}</span>}
                          <span className="hl-card-title">{m.title || ' '}</span>
                          {m.date && <span className="hl-card-date">{fmtDate(m.date, view.lang)}</span>}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}

            {view.openWhen.length > 0 && (
              <section className="hl-ow hl-after" aria-label={T.openWhen}>
                <h2 className="hl-h2">{T.openWhen}</h2>
                <div className="hl-ow-row">
                  {view.openWhen.map((o, i) => (
                    <button key={i} type="button" className="hl-ow-env" style={{ ['--r' as string]: (i - 1) * 3 + 'deg' }} onClick={() => setOw(i)}>
                      <span className="hl-ow-flap" aria-hidden="true" />
                      <span>{o.title}</span>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {view.features.reply && <Reply T={T} mode={mode} replied={view.replied} onReply={onReply} />}
          </>
        )}
      </div>

      {active && view.moments[active.i] && <MomentSheet m={view.moments[active.i]} T={T} lang={view.lang} from={active.from} rot={active.rot} onClose={() => setActive(null)} />}
      {ow !== null && view.openWhen[ow] && (
        <Sheet onClose={() => setOw(null)} T={T} label={view.openWhen[ow].title} from={null} rot={0}>
          <div className="hl-ow-letter">
            <h2>{view.openWhen[ow].title}</h2>
            {view.openWhen[ow].body.split(/\n\s*\n/).map((p, i) => <p key={i}>{p}</p>)}
            <p className="hl-sign">{view.signature}</p>
          </div>
        </Sheet>
      )}
    </div>
  );
}

const fmtDate = (d: string, lang: string) => {
  const [y, m, day] = d.split('-').map(Number);
  if (!y) return d;
  return lang === 'en' ? new Date(Date.UTC(y, m - 1, day)).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : `${y} оны ${m} сарын ${day}`;
};
const photoStyle = (m: MomentView): React.CSSProperties => ({ objectPosition: `${m.photo_x}% ${m.photo_y}%`, transform: `scale(${m.photo_zoom})`, transformOrigin: `${m.photo_x}% ${m.photo_y}%` });

/* ---------- table dressing ---------- */

/** A loose bouquet of cut-out botanical plates lying on the table. */
export function Bouquet({ images, extra, className, seed }: { images: string[]; extra: string[]; className: string; seed: number }) {
  const stems = useMemo(() => {
    const list = [...images, ...images, ...images].slice(0, 4);
    if (extra[0]) list.splice(2, 0, extra[0]);
    return list.map((src, i) => ({ src, rot: (i - (list.length - 1) / 2) * 17 + (seed === 1 ? -8 : 8), x: (i - (list.length - 1) / 2) * 18, s: 1 - Math.abs(i - (list.length - 1) / 2) * 0.09, z: 10 - Math.abs(i - 2) }));
  }, [images, extra, seed]);
  if (!images.length) return null;
  return (
    <div className={className} aria-hidden="true">
      {stems.map((s, i) => (
        <img key={i} src={s.src} alt="" draggable={false} style={{ transform: `translateX(${s.x}%) rotate(${s.rot}deg) scale(${s.s})`, zIndex: s.z }} />
      ))}
    </div>
  );
}

export function Candle() {
  return (
    <div className="hl-taper" aria-hidden="true">
      <div className="hl-glow" />
      <svg viewBox="0 0 60 150">
        <path className="hl-flame" d="M30 20 C 21 34 23 46 30 49 C 37 46 39 34 30 20z" fill="#FFC36A" />
        <path d="M30 31 C 27 38 28 44 30 46 C 32 44 33 38 30 31z" fill="#FFF3D6" />
        <line x1="30" y1="47" x2="30" y2="54" stroke="#2A1D16" strokeWidth="1.6" />
        <rect x="19" y="54" width="22" height="84" rx="3" fill="#F2E4CE" />
        <path d="M19 60 q5 7 0 14" stroke="#E2CDAE" strokeWidth="3" fill="none" />
        <ellipse cx="30" cy="140" rx="26" ry="7" fill="#9C7A4C" />
      </svg>
    </div>
  );
}

/** Falling petals (tsParticles). Started only after the seal is broken. */
function Petals({ colors }: { colors: string[] }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let container: { destroy: () => void } | undefined;
    let cancelled = false;
    (async () => {
      try {
        const [{ tsParticles }, { loadSlim }] = await Promise.all([import('@tsparticles/engine'), import('@tsparticles/slim')]);
        await loadSlim(tsParticles);
        if (cancelled || !ref.current) return;
        const petal = (c: string) => 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 32"><path d="M2 16 C 8 2 30 0 38 14 C 30 30 8 30 2 16z" fill="${c}"/><path d="M6 16 C 16 12 26 13 36 15" stroke="rgba(255,255,255,.35)" stroke-width="1.5" fill="none"/></svg>`);
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const opts: any = {
          fullScreen: { enable: false }, detectRetina: true, fpsLimit: 50,
          particles: {
            number: { value: 16, density: { enable: true } },
            shape: { type: 'image', options: { image: colors.map(c => ({ src: petal(c), width: 40, height: 32 })) } },
            size: { value: { min: 7, max: 13 } }, opacity: { value: { min: 0.7, max: 0.95 } },
            move: { enable: true, direction: 'bottom', speed: { min: 0.6, max: 1.4 }, straight: false, outModes: { default: 'out' }, drift: { min: -0.6, max: 0.6 } },
            rotate: { value: { min: 0, max: 360 }, animation: { enable: true, speed: 6 }, direction: 'random' },
            wobble: { enable: true, distance: 12, speed: { min: -6, max: 6 } },
            tilt: { enable: true, value: { min: 0, max: 360 }, animation: { enable: true, speed: 12 }, direction: 'random' }
          }
        };
        container = (await tsParticles.load({ id: 'hl-petals-' + Math.random().toString(36).slice(2), element: ref.current, options: opts })) as unknown as { destroy: () => void } | undefined;
      } catch { /* petals are decoration only */ }
    })();
    return () => { cancelled = true; container?.destroy(); };
  }, [colors]);
  return <div ref={ref} className="hl-petals" aria-hidden="true" />;
}

/** Garden and Heirloom: two butterflies drifting over the table. */
function Butterflies() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!ref.current) return;
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>('.hl-bf').forEach((b, i) => {
        const drift = () => gsap.to(b, { x: `random(-40, ${innerWidth * 0.6})`, y: `random(0, ${innerHeight * 0.5})`, rotation: 'random(-25, 25)', duration: 'random(5, 8)', ease: 'sine.inOut', onComplete: drift });
        gsap.set(b, { x: i ? innerWidth * 0.55 : 20, y: i ? innerHeight * 0.4 : 80 });
        drift();
      });
    }, ref);
    return () => ctx.revert();
  }, []);
  const wing = (c1: string, c2: string) => (
    <svg viewBox="0 0 40 30"><g className="hl-wing hl-wing-l"><path d="M20 15 C 10 0 0 4 3 13 C 5 19 14 18 20 15z" fill={c1} /><path d="M20 16 C 12 20 6 28 12 28 C 17 28 19 22 20 16z" fill={c2} /></g><g className="hl-wing hl-wing-r"><path d="M20 15 C 30 0 40 4 37 13 C 35 19 26 18 20 15z" fill={c1} /><path d="M20 16 C 28 20 34 28 28 28 C 23 28 21 22 20 16z" fill={c2} /></g><rect x="19.2" y="10" width="1.6" height="12" rx=".8" fill="#2A1D16" /></svg>
  );
  return (
    <div ref={ref} className="hl-bfs" aria-hidden="true">
      <div className="hl-bf">{wing('#E9A23B', '#F4CB7A')}</div>
      <div className="hl-bf hl-bf-2">{wing('#7FA6C9', '#BFD5E8')}</div>
    </div>
  );
}

/* ---------- envelope + seal ---------- */

function Envelope({ view, T, busy, onOpen }: { view: LetterView; T: LetterText; busy: boolean; onOpen: () => void }) {
  return (
    <div className="hl-env-wrap">
      <div className="hl-env">
        <div className="hl-env-back" />
        <div className="hl-env-sheet"><span>{view.recipient}</span></div>
        <div className="hl-env-front" />
        <div className="hl-env-flap" />
        <p className="hl-env-to">{view.recipient}</p>
        <button type="button" className="hl-seal" onClick={onOpen} aria-label={T.tapSeal} disabled={busy}>
          <span className="hl-seal-l"><Seal /></span>
          <span className="hl-seal-r"><Seal /></span>
          <svg className="hl-crack-svg" viewBox="0 0 80 80" aria-hidden="true"><path className="hl-crack" d="M42 6 L36 26 L46 40 L35 56 L41 74" pathLength={1} /></svg>
        </button>
      </div>
      <p className="hl-tap">{T.tapSeal}</p>
    </div>
  );
}

function Seal() {
  return (
    <svg viewBox="0 0 80 80" aria-hidden="true">
      <defs>
        <radialGradient id="hlWax" cx="38%" cy="32%" r="75%"><stop offset="0" stopColor="var(--wax-hi)" /><stop offset=".55" stopColor="var(--wax)" /><stop offset="1" stopColor="var(--wax-lo)" /></radialGradient>
      </defs>
      <path d="M40 3 C 52 1 61 9 69 13 C 77 21 79 30 77 40 C 79 52 71 61 67 69 C 57 77 48 79 40 77 C 28 79 19 73 13 67 C 5 59 1 50 3 40 C 1 28 9 19 13 13 C 21 5 30 3 40 3z" fill="url(#hlWax)" />
      <circle cx="40" cy="40" r="24" fill="none" stroke="var(--wax-lo)" strokeWidth="3" opacity=".55" />
      <circle cx="40" cy="40" r="21" fill="none" stroke="var(--wax-hi)" strokeWidth="1" opacity=".5" />
      <path d="M40 53 C 31 46 25 40 25 33.5 C 25 28 29.5 25 33.5 25 C 36.5 25 39 27 40 29.5 C 41 27 43.5 25 46.5 25 C 50.5 25 55 28 55 33.5 C 55 40 49 46 40 53z" fill="var(--wax-lo)" opacity=".75" />
    </svg>
  );
}

/** Gold corner ornaments, drawn for Хайрт (no third-party artwork). */
function Corners() {
  const c = <svg viewBox="0 0 60 60"><path d="M4 56 V22 C 4 12 12 4 22 4 H56" /><path d="M12 56 V26 C 12 18 18 12 26 12 H56" /><path d="M20 20 C 26 14 34 16 32 24 C 30 30 22 28 24 22" /><circle cx="4" cy="56" r="2.4" /><circle cx="56" cy="4" r="2.4" /></svg>;
  return <div className="hl-corners" aria-hidden="true"><i>{c}</i><i>{c}</i><i>{c}</i><i>{c}</i></div>;
}

/* ---------- moments ---------- */

function MomentSheet({ m, T, lang, from, rot, onClose }: { m: MomentView; T: LetterText; lang: string; from: DOMRect | null; rot: number; onClose: () => void }) {
  const song = songEmbed(m.song);
  return (
    <Sheet onClose={onClose} T={T} label={m.title || T.moments} from={from} rot={rot}>
      {m.photoUrl && <div className="hl-photo"><img src={m.photoUrl} alt={m.title} style={photoStyle(m)} /></div>}
      {m.date && <p className="hl-m-date">{fmtDate(m.date, lang)}</p>}
      {m.title && <h2 className="hl-m-title">{m.title}</h2>}
      {m.text && m.text.split(/\n\s*\n/).map((p, k) => <p key={k} className="hl-m-text">{p}</p>)}
      {m.place && (m.place.name || m.place.lat != null) && (
        <div className="hl-m-place">
          {m.place.name && <p><b>{T.place}:</b> {m.place.name}</p>}
          {m.place.lat != null && m.place.lng != null && <MapView lat={m.place.lat} lng={m.place.lng} height={180} />}
        </div>
      )}
      {song && (
        <div className={`hl-song hl-song-${song.kind}`}>
          <iframe src={song.src} title={T.song} loading="lazy" referrerPolicy="strict-origin" allow="autoplay; clipboard-write; encrypted-media; picture-in-picture" allowFullScreen />
        </div>
      )}
    </Sheet>
  );
}

/** A card lifted off the table: the panel grows out of the card that was tapped. */
export function Sheet({ children, onClose, T, label, from, rot }: { children: React.ReactNode; onClose: () => void; T: LetterText; label: string; from: DOMRect | null; rot: number }) {
  const [theme] = useState(() => { const h = document.querySelector('.hl'); return h ? `hl-sheet-host ${[...h.classList].filter(c => c.startsWith('hl-t-')).join(' ')}` : ''; });
  const ref = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const p = panel.current;
    if (!p || !from || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const r = p.getBoundingClientRect();
    gsap.from(p, { x: from.left + from.width / 2 - (r.left + r.width / 2), y: from.top + from.height / 2 - (r.top + r.height / 2), scale: Math.max(0.2, from.width / r.width), rotation: rot, opacity: 0.4, duration: 0.55, ease: 'power3.out' });
  }, [from, rot]);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.querySelector<HTMLElement>('.hl-close')?.focus({ preventScroll: true });
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', k);
    return () => { document.removeEventListener('keydown', k); prev?.focus?.({ preventScroll: true }); };
  }, [onClose]);
  // Portalled to <body> so it sits above everything on the page (bars, ribbons), not just the letter.
  return createPortal(
    <div className={`hl-sheet ${theme}`} ref={ref}>
      <div className="hl-sheet-back" onClick={onClose} />
      <div className="hl-sheet-panel" ref={panel} role="dialog" aria-modal="true" aria-label={label}>
        <button type="button" className="hl-close" onClick={onClose}>{T.close}</button>
        {children}
      </div>
    </div>,
    document.body
  );
}

/* ---------- extras ---------- */

/** Reads the letter with the browser's own voice (Web Speech API). Hidden where unsupported. */
export function ReadAloud({ view }: { view: Pick<LetterView, 'lang' | 'recipient' | 'body' | 'signature'> }) {
  const [ok, setOk] = useState(false);
  const [on, setOn] = useState(false);
  useEffect(() => { setOk('speechSynthesis' in window); return () => { try { speechSynthesis.cancel(); } catch { /* ignore */ } }; }, []);
  if (!ok) return null;
  const label = view.lang === 'en' ? (on ? 'Stop reading' : 'Read aloud') : on ? 'Зогсоох' : 'Чанга уншуулах';
  const toggle = () => {
    if (on) { speechSynthesis.cancel(); setOn(false); return; }
    const u = new SpeechSynthesisUtterance(`${view.recipient}. ${view.body}. ${view.signature}`);
    u.lang = view.lang === 'en' ? 'en-US' : 'mn-MN';
    const voice = speechSynthesis.getVoices().find(v => v.lang.toLowerCase().startsWith(view.lang === 'en' ? 'en' : 'mn'));
    if (voice) u.voice = voice;
    u.rate = 0.95;
    u.onend = u.onerror = () => setOn(false);
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
    setOn(true);
  };
  return <button type="button" className="hl-pill" onClick={toggle} aria-pressed={on}>{label}</button>;
}

function Voice({ src, T }: { src: string; T: LetterText }) {
  const a = useRef<HTMLAudioElement | null>(null);
  const [on, setOn] = useState(false);
  const [p, setP] = useState(0);
  const toggle = () => {
    if (!a.current) {
      a.current = new Audio(src);
      a.current.ontimeupdate = () => setP(a.current!.duration ? a.current!.currentTime / a.current!.duration : 0);
      a.current.onended = () => { setOn(false); setP(0); };
    }
    if (a.current.paused) a.current.play().then(() => setOn(true)).catch(() => setOn(false));
    else { a.current.pause(); setOn(false); }
  };
  useEffect(() => () => a.current?.pause(), []);
  return (
    <button type="button" className="hl-pill hl-voice" onClick={toggle} aria-pressed={on}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10.5" className="ring" pathLength={100} style={{ strokeDasharray: `${p * 100} 100` }} />{on ? <path d="M9 8v8M15 8v8" /> : <path d="M10 8l6 4-6 4z" />}</svg>
      {on ? T.pause : T.voice}
    </button>
  );
}

function Reply({ T, mode, replied, onReply }: { T: LetterText; mode: LetterMode; replied: boolean; onReply?: (b: string) => Promise<boolean> }) {
  const [text, setText] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>(replied ? 'sent' : 'idle');
  if (state === 'sent') return <section className="hl-reply hl-after"><p>{replied ? T.replyDone : T.replySent}</p></section>;
  const live = mode === 'live';
  return (
    <section className="hl-reply hl-after" aria-label={T.replyTitle}>
      <h2 className="hl-h2">{T.replyTitle}</h2>
      <p className="hl-hint">{live ? T.replyHint : T.sampleReply}</p>
      <form onSubmit={async e => {
        e.preventDefault();
        if (!live || !onReply || !text.trim()) return;
        setState('sending');
        setState((await onReply(text.trim())) ? 'sent' : 'error');
      }}>
        <label className="hl-sr" htmlFor="hl-reply">{T.replyTitle}</label>
        <textarea id="hl-reply" value={text} onChange={e => setText(e.target.value.slice(0, 1000))} rows={4} disabled={!live} />
        {state === 'error' && <p className="hl-err" role="alert">{T.replyFailed}</p>}
        <button type="submit" disabled={!live || state === 'sending' || !text.trim()}>{T.send}</button>
      </form>
    </section>
  );
}
