'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import type { Flower, LetterView } from '@/lib/types';
import { PAPER_HEX } from '@/lib/types';
import { letterText } from '@/lib/i18n';
import { FLOWER_IMAGES, TABLE_IMAGES } from '@/lib/assets';
import { useReducedMotion, useStorage, writeStorage } from '@/lib/hooks';
import { fmtDate, photoStyle, Bouquet, Candle, Petals, Butterflies, Envelope, Corners, MomentSheet, Sheet, Voice, Reply } from './letter-parts';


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
  const [stage, setPhase] = useState<'sealed' | 'opening' | 'open'>('sealed');
  // Already opened in this tab, or reduced motion: straight to the open letter (with a fade).
  const remembered = useStorage(storageKey ? 'hl-open-' + storageKey : null, 'session') !== null;
  const phase = reduce || remembered ? 'open' : stage;
  const [seen, setSeen] = useState<string[]>([]);
  const [active, setActive] = useState<{ i: number; from: DOMRect | null; rot: number } | null>(null);
  const [ow, setOw] = useState<number | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const tl = useRef<gsap.core.Timeline | null>(null);
  const audio = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (storageKey && phase === 'open' && !remembered) writeStorage('hl-open-' + storageKey, '1', 'session');
  }, [storageKey, phase, remembered]);
  useEffect(() => () => { tl.current?.kill(); audio.current?.pause(); }, []);

  /** Background music. Started from the seal tap: the tap is the gesture browsers require before playing sound. */
  const startMusic = useCallback(() => {
    if (view.music?.kind !== 'track') return;
    if (!audio.current) { audio.current = new Audio(view.music.src); audio.current.loop = true; audio.current.volume = 0.6; }
    audio.current.play().then(() => setPlaying(true), () => setPlaying(false));
  }, [view.music]);
  const toggleMusic = () => { if (playing) { audio.current?.pause(); setPlaying(false); } else startMusic(); };

  /**
   * The opening: one timeline, steps one after another (≤ 3.5 s). The envelope is four layers, back to front:
   * back panel → letter sheet → front pocket → flap + seal. The sheet only ever moves inside that stack, under the pocket,
   * until it has fully cleared the top edge; only then does the real letter (laid out, hidden, from the first render, so
   * nothing jumps) take its place in front of everything, move to the centre and unfold.
   */
  const open = useCallback(() => {
    if (phase !== 'sealed') return;
    startMusic();
    const el = root.current;
    if (reduce || !el) { setPhase('open'); return; }
    const q = gsap.utils.selector(el);
    const [sheet] = q('.hl-env-sheet') as HTMLElement[];
    const [letter] = q('.hl-letter') as HTMLElement[];
    const [flap] = q('.hl-env-flap') as HTMLElement[];
    if (!sheet || !letter || !flap) { setPhase('open'); return; }
    setPhase('opening');
    // How far the sheet rises: until its bottom edge is above the envelope's top edge (plus a small gap).
    const rise = sheet.offsetTop + sheet.offsetHeight + 8;
    const sr = sheet.getBoundingClientRect(), lr = letter.getBoundingClientRect();
    const k = sr.width / lr.width;
    // The letter starts exactly where the risen sheet is, at the sheet's width.
    const from = { x: sr.left - lr.left, y: sr.top - rise - lr.top, scale: k };
    // Folded, the letter shows exactly the sheet's height, so the swap is invisible; it then unfolds in two steps.
    const shut = Math.max(0, 100 - (sr.height / (lr.height * k)) * 100);
    const half = shut / 2;
    const lines = q('.hl-dear, .hl-line, .hl-sign');
    const after = q('.hl-card-slot, .hl-after, .hl-reply');
    const finish = () => {
      // Keep visibility (the sealed class is removed on the next render) and the table's closer framing.
      gsap.set([letter, ...lines, ...after], { clearProps: 'transform,opacity,clipPath,zIndex' });
      setPhase('open');
    };
    const t = gsap.timeline({ defaults: { ease: 'power2.out' }, onComplete: finish });
    t.set(letter, { visibility: 'visible', autoAlpha: 0, zIndex: 5, transformOrigin: '0 0', ...from, clipPath: `inset(0% 0% ${shut}% 0%)` })
      .set(lines, { opacity: 0 })
      .set(after, { autoAlpha: 0, y: 18 })
      // 1. seal cracks (0 – 0.4 s)
      .to(q('.hl-seal'), { scale: 0.94, duration: 0.08, yoyo: true, repeat: 1, ease: 'power1.inOut' }, 0)
      .to(q('.hl-crack'), { strokeDashoffset: 0, duration: 0.16, ease: 'power1.in' }, 0.04)
      .to(q('.hl-seal-l'), { x: -26, y: 20, rotation: -28, autoAlpha: 0, duration: 0.24, ease: 'power2.in' }, 0.16)
      .to(q('.hl-seal-r'), { x: 26, y: 24, rotation: 24, autoAlpha: 0, duration: 0.24, ease: 'power2.in' }, 0.16)
      .to(q('.hl-tap'), { autoAlpha: 0, duration: 0.2 }, 0.1)
      // 2. flap opens around its top edge (0.4 – 0.96 s). Exactly at 90° (edge-on, covering nothing) it moves behind the sheet.
      .to(flap, { rotateX: 90, transformPerspective: 1600, duration: 0.28, ease: 'power1.in' }, 0.4)
      .set(flap, { zIndex: 1 }, 0.68)
      .to(flap, { rotateX: 180, transformPerspective: 1600, duration: 0.28, ease: 'power1.out' }, 0.68)
      // 3. the sheet slides up out of the top opening (0.96 – 1.76 s), always under the front pocket
      .to(sheet, { y: -rise, duration: 0.8, ease: 'power2.inOut' }, 0.96)
      // 4. fully out: the real letter takes the sheet's place in front of everything (no overlap with the pocket at
      //    this moment), moves to the centre while the envelope fades and slides down (1.76 – 2.3 s)
      .set(letter, { autoAlpha: 1 }, 1.76)
      .set(sheet, { autoAlpha: 0 }, 1.76)
      .to(letter, { x: 0, y: 0, scale: 1, duration: 0.54, ease: 'power2.inOut' }, 1.76)
      .to(q('.hl-env-back, .hl-env-front, .hl-env-flap, .hl-env-to'), { y: 40, autoAlpha: 0, duration: 0.45, ease: 'power1.in' }, 1.8)
      // 5. the letter unfolds, two folds (2.3 – 2.78 s), and the table comes a little closer
      .to(letter, { clipPath: `inset(0% 0% ${half}% 0%)`, duration: 0.22, ease: 'power1.inOut' }, 2.3)
      .to(letter, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.26, ease: 'power1.out' }, 2.52)
      .fromTo(q('.hl-fold'), { opacity: 0.55 }, { opacity: 0, duration: 0.4, ease: 'power1.in' }, 2.4)
      .to(q('.hl-scene'), { scale: 1.04, duration: 1.0, ease: 'power1.inOut' }, 2.3)
      // 6. lines fade in (2.8 – 3.15 s), then the moments are set down on the table (3.15 – 3.45 s)
      .to(lines, { opacity: 1, duration: 0.22, stagger: Math.min(0.05, 0.13 / Math.max(1, lines.length)), ease: 'power1.out' }, 2.8)
      .to(after, { autoAlpha: 1, y: 0, duration: 0.26, stagger: Math.min(0.03, 0.04 / Math.max(1, after.length)) }, 3.15);
    tl.current = t;
  }, [phase, reduce, startMusic]);

  const skip = () => tl.current?.progress(1);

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

  const cls = `hl hl-${view.light} hl-tb-${view.table} hl-t-letter${compact ? ' hl-compact' : ''}${ready ? ' is-ready' : ''}${candle ? ' hl-lit' : ''}${phase !== 'open' ? ' hl-sealed' : ''}${reduce ? ' hl-reduce' : ''}`;
  return (
    <div ref={root} className={cls} lang={view.lang} style={{ ['--paper' as string]: PAPER_HEX[view.paper], ['--night' as string]: night }}>
      <div className="hl-scene" aria-hidden="true">
        <div className="hl-table" style={{ backgroundImage: `url(${table})` }} />
        <div className="hl-light" />
        {view.features.day_night && <div className="hl-night" />}
        <Bouquet images={main} extra={extra} className="hl-bq hl-bq-a" seed={1} />
        <Bouquet images={main} extra={extra} className="hl-bq hl-bq-b" seed={2} />
      </div>
      {candle && <Candle />}
      {view.features.petals && !reduce && phase !== 'sealed' && <Petals colors={PETAL_COLORS[view.flower]} />}
      {view.features.butterflies && !reduce && ready && <Butterflies />}
      {mode === 'preview' && <div className="hl-ribbon" aria-hidden="true">{T.preview}</div>}
      {!ready && <p className="hl-loading" role="status">{T.loading}</p>}

      <div className="hl-stage">
        {phase !== 'open' && (
          <div className="hl-env-layer">
            <Envelope view={view} T={T} busy={phase === 'opening'} onOpen={open} />
            {phase === 'opening' && <button type="button" className="hl-skip" onClick={skip}>{T.skip}</button>}
          </div>
        )}
        <>
            <article className="hl-letter" aria-label={view.recipient} aria-hidden={phase !== 'open' ? true : undefined}>
              <Corners />
              <span className="hl-fold hl-fold-1" aria-hidden="true" /><span className="hl-fold hl-fold-2" aria-hidden="true" />
              <p className="hl-dear">{view.recipient}{view.recipient ? ',' : ''}</p>
              <div className="hl-body">
                {view.body.trim().split(/\n\s*\n/).map((p, i) => (
                  <p key={i}>{p.split('\n').map((l, k, a) => (<span key={k} className="hl-line">{l}{k < a.length - 1 && <br />}</span>))}</p>
                ))}
              </div>
              <p className="hl-sign">{view.signature}</p>
              {view.music?.kind === 'track' && <p className="hl-credit">{T.music}: {view.music.credit}</p>}
            </article>

            <div className="hl-after hl-tools">
              {view.music?.kind === 'track' && <button type="button" className="hl-pill" aria-pressed={playing} onClick={toggleMusic}>{playing ? `♪ ${T.musicOff}` : `♪ ${T.musicOn}`}</button>}
              {view.voiceUrl && <Voice src={view.voiceUrl} T={T} />}
            </div>
            {view.music?.kind === 'embed' && (
              <div className="hl-after hl-embed">
                <iframe title={T.song} src={view.music.src} loading="lazy" allow="encrypted-media; picture-in-picture" referrerPolicy="no-referrer" height={view.music.service === 'spotify' ? 80 : 200} />
              </div>
            )}

            {n > 0 && (
              <section className="hl-moments" aria-label={T.moments}>
                <p className="hl-hint hl-after">{T.tapMoment}</p>
                <ul className="hl-desk">
                  {view.moments.map((m, i) => {
                    const rot = ((i * 37) % 13) - 6;
                    return (
                      <li key={m.id} className="hl-card-slot" style={{ ['--r' as string]: rot + 'deg', ['--dy' as string]: ((i * 23) % 17) - 8 + 'px' }}>
                        <button type="button" className={`hl-card${seen.includes(m.id) ? ' is-seen' : ''}`} onClick={e => openMoment(i, e.currentTarget, rot)} aria-label={m.title || `${T.moments} ${i + 1}`}>
                          {/* eslint-disable-next-line @next/next/no-img-element -- private photo (signed URL): must not go through the shared image optimizer cache */}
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

export { Bouquet, Candle, Sheet } from './letter-parts';
