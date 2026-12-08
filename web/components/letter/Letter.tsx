'use client';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import type { Flower, LetterView } from '@/lib/types';
import { PAPER_HEX } from '@/lib/types';
import { letterText } from '@/lib/i18n';
import { FLOWER_IMAGES, TABLE_IMAGES } from '@/lib/assets';
import { useReducedMotion, useStorage, writeStorage } from '@/lib/hooks';
import { fmtDate, photoStyle, Bouquet, Candle, Petals, Butterflies, Envelope, Corners, MomentSheet, Sheet, ReadAloud, Voice, Reply } from './letter-parts';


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
  // Already opened in this tab, or reduced motion: straight to the open letter.
  const remembered = useStorage(storageKey ? 'hl-open-' + storageKey : null, 'session') !== null;
  const phase = reduce || remembered ? 'open' : stage;
  const [seen, setSeen] = useState<string[]>([]);
  const [active, setActive] = useState<{ i: number; from: DOMRect | null; rot: number } | null>(null);
  const [ow, setOw] = useState<number | null>(null);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (storageKey && phase === 'open' && !remembered) writeStorage('hl-open-' + storageKey, '1', 'session');
  }, [storageKey, phase, remembered]);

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

export { Bouquet, Candle, Sheet, ReadAloud } from './letter-parts';
