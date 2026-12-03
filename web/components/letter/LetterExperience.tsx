'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import type { LetterView, MomentView, Flower } from '@/lib/types';
import { PAPER_HEX } from '@/lib/types';
import { letterText, type LetterText } from '@/lib/i18n';
import { songEmbed } from '@/lib/song';
import { FlowerBed, FLOWER_COMPONENT, PETAL_COLOR } from './Flowers';

const MapView = dynamic(() => import('./MapView').then(m => m.MapView), { ssr: false, loading: () => <div className="hx-map" style={{ height: 200 }} /> });

function useReducedMotion() {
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

type Mode = 'live' | 'preview' | 'demo';
type Props = {
  view: LetterView;
  mode: Mode;
  /** live mode: posts the one reply */
  onReply?: (body: string) => Promise<boolean>;
  /** start with the letter already open (editor thumbnails) */
  startOpen?: boolean;
  storageKey?: string;
  compact?: boolean;
};

export function LetterExperience({ view, mode, onReply, startOpen, storageKey, compact }: Props) {
  const T = letterText[view.lang] ?? letterText.mn;
  const reduce = useReducedMotion();
  const [phase, setPhase] = useState<'sealed' | 'opening' | 'open'>(startOpen ? 'open' : 'sealed');
  const [opened, setOpened] = useState(0); // moments opened so far; the next one unlocks after each
  const [active, setActive] = useState<number | null>(null);
  const [owActive, setOwActive] = useState<number | null>(null);
  const letterRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!storageKey) return;
    try {
      const v = sessionStorage.getItem('hx-open-' + storageKey);
      if (v) { setPhase('open'); setOpened(Math.min(+v || 0, view.moments.length)); }
    } catch { /* storage unavailable */ }
  }, [storageKey, view.moments.length]);
  useEffect(() => {
    if (!storageKey || phase !== 'open') return;
    try { sessionStorage.setItem('hx-open-' + storageKey, String(opened)); } catch { /* ignore */ }
  }, [storageKey, phase, opened]);

  const openSeal = useCallback(() => {
    if (phase !== 'sealed') return;
    if (reduce) { setPhase('open'); return; }
    setPhase('opening');
    setTimeout(() => setPhase('open'), 1750);
  }, [phase, reduce]);

  useEffect(() => {
    if (phase === 'open' && !startOpen) letterRef.current?.focus({ preventScroll: true });
  }, [phase, startOpen]);

  const openMoment = (i: number) => {
    if (i > opened) return;
    setActive(i);
    if (i === opened) setOpened(opened + 1);
  };

  const n = view.moments.length;
  // Heirloom: the sky darkens as the moments are opened.
  const night = view.features.day_night ? (phase !== 'open' ? 0 : n ? 0.45 + 0.55 * (opened / n) : 1) : view.light === 'evening' ? 1 : 0;
  const cls = `hx hx-t-${view.slug} hx-${view.light} ${compact ? 'hx-compact' : ''} ${phase === 'open' ? 'is-open' : ''}`;

  return (
    <div className={cls} style={{ ['--paper' as string]: PAPER_HEX[view.paper] }}>
      <Sky light={view.light} dayNight={view.features.day_night} night={night} />
      {view.features.petals && phase !== 'sealed' && !reduce && <Petals flower={view.flower} />}
      {mode === 'preview' && <div className="hx-ribbon" aria-hidden="true">{T.preview}</div>}

      <div className="hx-stage">
        {phase !== 'open' ? (
          <Envelope view={view} T={T} opening={phase === 'opening'} onOpen={openSeal} />
        ) : (
          <>
            <article ref={letterRef} tabIndex={-1} className={`hx-letter ${startOpen ? '' : 'hx-unfold'}`} aria-label={view.recipient_name}>
              <LetterOrnament slug={view.slug} flower={view.flower} />
              <p className="hx-dear">{view.recipient_name}{view.recipient_name ? ',' : ''}</p>
              <div className="hx-body">
                {view.body.trim().split(/\n\s*\n/).map((p, i) => (
                  <p key={i}>{p.split('\n').map((l, k, a) => (<span key={k}>{l}{k < a.length - 1 && <br />}</span>))}</p>
                ))}
              </div>
              <p className="hx-sign">{view.signature}</p>
            </article>

            {view.voiceUrl && <Voice src={view.voiceUrl} T={T} />}

            {n > 0 && (
              <section className="hx-moments" aria-label={T.moments}>
                <h2 className="hx-h2">{T.moments}</h2>
                <p className="hx-hint">{T.tapMoment}</p>
                <MomentField view={view} opened={opened} onOpen={openMoment} />
              </section>
            )}

            {view.openWhen.length > 0 && (
              <section className="hx-ow" aria-label={T.openWhen}>
                <h2 className="hx-h2">{T.openWhen}</h2>
                <div className="hx-ow-grid">
                  {view.openWhen.map((o, i) => (
                    <button key={i} type="button" className="hx-ow-env" onClick={() => setOwActive(i)}>
                      <span className="hx-ow-flap" aria-hidden="true" />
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

      <FlowerBed flower={view.flower} width={1200} className="hx-bed-wide" />
      <FlowerBed flower={view.flower} width={420} className="hx-bed-narrow" />

      {active !== null && view.moments[active] && <MomentSheet m={view.moments[active]} T={T} i={active} n={n} onClose={() => setActive(null)} />}
      {owActive !== null && (
        <Sheet onClose={() => setOwActive(null)} T={T} label={view.openWhen[owActive].title}>
          <div className="hx-ow-letter">
            <h2>{view.openWhen[owActive].title}</h2>
            {view.openWhen[owActive].body.split(/\n\s*\n/).map((p, i) => <p key={i}>{p}</p>)}
            <p className="hx-sign">{view.signature}</p>
          </div>
        </Sheet>
      )}
    </div>
  );
}

/* ---------- scene pieces ---------- */

function Sky({ light, dayNight, night }: { light: 'morning' | 'evening'; dayNight: boolean; night: number }) {
  const stars = useMemo(() => Array.from({ length: 60 }, (_, i) => ({ x: (i * 53) % 100, y: (i * 29) % 55, r: (i % 3) * 0.4 + 0.6, d: (i % 7) * 0.4 })), []);
  return (
    <div className="hx-sky" aria-hidden="true">
      <div className={`hx-sky-base hx-sky-${dayNight ? 'morning' : light}`} />
      {(dayNight || light === 'evening') && (
        <div className="hx-sky-night" style={{ opacity: dayNight ? night : 1 }}>
          {stars.map((s, i) => <i key={i} style={{ left: s.x + '%', top: s.y + '%', width: s.r * 2, height: s.r * 2, animationDelay: s.d + 's' }} />)}
        </div>
      )}
      {light === 'evening' && !dayNight && <Candle />}
      {light === 'morning' && !dayNight && <div className="hx-sun" />}
      {dayNight && <div className="hx-moon" style={{ opacity: night }} />}
    </div>
  );
}

function Candle() {
  return (
    <svg className="hx-candle" viewBox="0 0 60 140" aria-hidden="true">
      <ellipse cx="30" cy="40" rx="26" ry="34" fill="url(#hxglow)" />
      <defs>
        <radialGradient id="hxglow"><stop offset="0" stopColor="#FFD28A" stopOpacity=".9" /><stop offset="1" stopColor="#FFB060" stopOpacity="0" /></radialGradient>
      </defs>
      <path className="hx-flame" d="M30 22 C 22 34 24 46 30 48 C 36 46 38 34 30 22z" fill="#FFC36A" />
      <path d="M30 32 C 27 38 28 44 30 45 C 32 44 33 38 30 32z" fill="#FFF3D6" />
      <line x1="30" y1="46" x2="30" y2="52" stroke="#3A2A20" strokeWidth="1.6" />
      <rect x="20" y="52" width="20" height="78" rx="3" fill="#F4E7D3" />
      <path d="M20 58 q4 6 0 12" stroke="#E6D3B8" strokeWidth="3" fill="none" />
      <ellipse cx="30" cy="132" rx="24" ry="6" fill="#B08A5A" />
    </svg>
  );
}

function Petals({ flower }: { flower: Flower }) {
  const cols = PETAL_COLOR[flower];
  const items = useMemo(() => Array.from({ length: 14 }, (_, i) => ({
    left: (i * 37 + 7) % 100, delay: (i * 0.9) % 9, dur: 9 + (i % 5) * 1.6, size: 10 + (i % 4) * 3, c: cols[i % cols.length], sway: (i % 2 ? 1 : -1) * (18 + (i % 3) * 10)
  })), [cols]);
  return (
    <div className="hx-petals" aria-hidden="true">
      {items.map((p, i) => (
        <span key={i} style={{ left: p.left + '%', animationDelay: p.delay + 's', animationDuration: p.dur + 's', width: p.size, height: p.size * 0.8, background: p.c, ['--sway' as string]: p.sway + 'px' }} />
      ))}
    </div>
  );
}

function Seal({ slug }: { slug: string }) {
  return (
    <svg viewBox="0 0 80 80" aria-hidden="true">
      <path d="M40 4 C 52 2 60 10 68 14 C 76 22 78 30 76 40 C 78 52 70 60 66 68 C 56 76 48 78 40 76 C 28 78 20 72 14 66 C 6 58 2 50 4 40 C 2 28 10 20 14 14 C 22 6 30 4 40 4z" className="hx-wax" />
      <circle cx="40" cy="40" r="24" className="hx-wax-ring" />
      <path d="M40 54 C 30 46 24 40 24 33 C 24 27 29 24 33 24 C 36 24 39 26 40 29 C 41 26 44 24 47 24 C 51 24 56 27 56 33 C 56 40 50 46 40 54z" className="hx-wax-mark" />
      {slug === 'heirloom' && <circle cx="40" cy="40" r="30" fill="none" stroke="rgba(255,240,200,.35)" strokeWidth="1" />}
    </svg>
  );
}

function Envelope({ view, T, opening, onOpen }: { view: LetterView; T: LetterText; opening: boolean; onOpen: () => void }) {
  return (
    <div className={`hx-env-wrap ${opening ? 'is-opening' : ''}`}>
      <div className="hx-env">
        <div className="hx-env-back" />
        <div className="hx-env-sheet"><span>{view.recipient_name}</span></div>
        <div className="hx-env-front" />
        <div className="hx-env-flap" />
        <p className="hx-env-to">{view.recipient_name}</p>
        <button type="button" className="hx-seal" onClick={onOpen} aria-label={T.tapSeal} disabled={opening}>
          <span className="hx-seal-l"><Seal slug={view.slug} /></span>
          <span className="hx-seal-r"><Seal slug={view.slug} /></span>
        </button>
      </div>
      <p className="hx-tap">{T.tapSeal}</p>
    </div>
  );
}

function LetterOrnament({ slug, flower }: { slug: string; flower: Flower }) {
  if (slug === 'note') return null;
  const F = FLOWER_COMPONENT[flower];
  return (
    <svg className="hx-orn" viewBox="0 0 120 60" aria-hidden="true">
      <g transform="rotate(-60 30 56)"><F x={30} y={56} s={0.42} h={80} tint={1} /></g>
      <g transform="rotate(60 90 56)"><F x={90} y={56} s={0.42} h={80} tint={0} /></g>
    </svg>
  );
}

/* ---------- moments ---------- */

function MomentField({ view, opened, onOpen }: { view: LetterView; opened: number; onOpen: (i: number) => void }) {
  const F = FLOWER_COMPONENT[view.flower];
  return (
    <ol className={`hx-field hx-field-${view.slug}`}>
      {view.moments.map((m, i) => {
        const state = i < opened ? 'seen' : i === opened ? 'next' : 'locked';
        return (
          <li key={m.id} style={{ ['--i' as string]: i }}>
            <button type="button" className={`hx-m hx-m-${state}`} onClick={() => onOpen(i)} disabled={state === 'locked'} aria-label={`${i + 1}. ${m.title || ''}`}>
              {view.slug === 'garden' ? (
                <svg viewBox="-40 -150 80 160" aria-hidden="true"><F x={0} y={0} s={0.9} h={110} tint={i} bud={state !== 'seen'} /></svg>
              ) : view.slug === 'heirloom' ? (
                <span className="hx-star" aria-hidden="true" />
              ) : (
                <span className="hx-print" aria-hidden="true">{m.photoUrl && state === 'seen' ? <img src={m.photoUrl} alt="" style={photoStyle(m)} /> : <b>{i + 1}</b>}</span>
              )}
              <span className="hx-m-label">{state === 'seen' ? m.title || `${i + 1}` : `${i + 1}`}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

const photoStyle = (m: MomentView): React.CSSProperties => ({ objectPosition: `${m.photo_x}% ${m.photo_y}%`, transform: `scale(${m.photo_zoom})`, transformOrigin: `${m.photo_x}% ${m.photo_y}%` });

function MomentSheet({ m, T, i, n, onClose }: { m: MomentView; T: LetterText; i: number; n: number; onClose: () => void }) {
  const song = songEmbed(m.song_url);
  return (
    <Sheet onClose={onClose} T={T} label={m.title || `${i + 1}`}>
      {m.photoUrl && (
        <div className="hx-photo"><img src={m.photoUrl} alt={m.title} style={photoStyle(m)} /></div>
      )}
      <p className="hx-m-num">{i + 1} / {n}</p>
      {m.title && <h2 className="hx-m-title">{m.title}</h2>}
      {m.text && m.text.split(/\n\s*\n/).map((p, k) => <p key={k} className="hx-m-text">{p}</p>)}
      {(m.place_name || (m.lat != null && m.lng != null)) && (
        <div className="hx-m-place">
          <p><b>{T.place}:</b> {m.place_name}</p>
          {m.lat != null && m.lng != null && <MapView lat={m.lat} lng={m.lng} height={180} />}
        </div>
      )}
      {song && (
        <div className={`hx-song hx-song-${song.kind}`}>
          <iframe src={song.src} title={T.song} loading="lazy" referrerPolicy="strict-origin" allow="autoplay; clipboard-write; encrypted-media; picture-in-picture" allowFullScreen />
        </div>
      )}
      {i + 1 < n && <p className="hx-hint">{T.next}</p>}
    </Sheet>
  );
}

export function Sheet({ children, onClose, T, label }: { children: React.ReactNode; onClose: () => void; T: LetterText; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.querySelector<HTMLElement>('.hx-close')?.focus();
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', k);
    return () => { document.removeEventListener('keydown', k); prev?.focus?.(); };
  }, [onClose]);
  return (
    <div className="hx-sheet" ref={ref}>
      <div className="hx-sheet-back" onClick={onClose} />
      <div className="hx-sheet-panel" role="dialog" aria-modal="true" aria-label={label}>
        <button type="button" className="hx-close" onClick={onClose}>{T.close}</button>
        {children}
      </div>
    </div>
  );
}

/* ---------- extras ---------- */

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
    <div className="hx-voice">
      <button type="button" onClick={toggle} aria-label={on ? T.pause : T.play} className={on ? 'on' : ''}>
        <svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="22" className="bg" /><circle cx="24" cy="24" r="22" className="ring" pathLength={100} style={{ strokeDasharray: `${p * 100} 100` }} />
          {on ? <g className="ic"><rect x="17" y="15" width="5" height="18" rx="1.5" /><rect x="26" y="15" width="5" height="18" rx="1.5" /></g> : <path className="ic" d="M19 15 L34 24 L19 33z" />}
        </svg>
      </button>
      <span>{T.voice}</span>
    </div>
  );
}

function Reply({ T, mode, replied, onReply }: { T: LetterText; mode: Mode; replied: boolean; onReply?: (b: string) => Promise<boolean> }) {
  const [text, setText] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>(replied ? 'sent' : 'idle');
  if (state === 'sent') return <section className="hx-reply"><p>{replied ? T.replyDone : T.replySent}</p></section>;
  return (
    <section className="hx-reply" aria-label={T.replyTitle}>
      <h2 className="hx-h2">{T.replyTitle}</h2>
      <p className="hx-hint">{mode === 'live' ? T.replyHint : T.sampleReply}</p>
      <form onSubmit={async e => {
        e.preventDefault();
        if (mode !== 'live' || !onReply || !text.trim()) return;
        setState('sending');
        setState((await onReply(text.trim())) ? 'sent' : 'error');
      }}>
        <label className="hx-sr" htmlFor="hx-reply">{T.replyTitle}</label>
        <textarea id="hx-reply" value={text} onChange={e => setText(e.target.value.slice(0, 1000))} rows={4} disabled={mode !== 'live'} />
        <button type="submit" disabled={mode !== 'live' || state === 'sending' || !text.trim()}>{T.send}</button>
      </form>
    </section>
  );
}
