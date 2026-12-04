'use client';
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { Photo, Section, Story } from '@/stories/types';
import { audio } from './audio';
import { stage } from './stage';
import { ui } from './ui';
import { nameDust } from './nameDust';

gsap.registerPlugin(ScrollTrigger);

type Of<T extends Section['type']> = Extract<Section, { type: T }>;
type Props<T extends Section['type']> = { s: Of<T>; story: Story; opened: boolean };

const reduced = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const useIso = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/** gsap.context bound to a section; reverted on unmount. */
function useMotion(ref: React.RefObject<HTMLElement | null>, fn: (el: HTMLElement, q: (s: string) => HTMLElement[]) => void, deps: unknown[] = []) {
  useIso(() => {
    const el = ref.current; if (!el || reduced()) return;
    const ctx = gsap.context(() => fn(el, s => gsap.utils.toArray<HTMLElement>(s, el)), el);
    return () => ctx.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

/** Sound only after the seal is open, once per element. */
const played = new WeakSet<Element>();
function once(el: Element, fn: () => void) { if (!stage.opened || played.has(el)) return; played.add(el); fn(); }

const paras = (t: string) => t.split(/\n\s*\n/).map(x => x.trim()).filter(Boolean);
/** Text split into letters for animation; letters are grouped by word so lines only break between words. */
const Letters = ({ text, className }: { text: string; className?: string }) => {
  let i = 0;
  const words = text.split(' ');
  return (
    <span className={className} aria-label={text}>
      {words.map((w, wi) => (
        <span key={wi}>
          <span className="st-word" aria-hidden="true">
            {[...w].map(ch => <span key={i} className="st-ch" style={{ '--i': i++ } as CSSProperties}>{ch}</span>)}
          </span>
          {wi < words.length - 1 && ' '}
        </span>
      ))}
    </span>
  );
};

function Img({ p, className, sizes }: { p: Photo; className?: string; sizes?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={p.src} alt={p.alt ?? p.caption ?? ''} className={className} loading="lazy" decoding="async" sizes={sizes} style={{ objectPosition: p.focus ?? '50% 50%' }} />;
}

/* ───────── Hero: the two names, with the artifact between them ───────── */
export function Hero({ s, story, opened }: Props<'hero'>) {
  const ref = useRef<HTMLElement>(null);
  const [a, b] = story.couple;
  useEffect(() => {
    const el = ref.current; if (!el || !opened) return;
    if (reduced()) { el.classList.add('is-in'); return; }
    // Names gather out of glowing dust from the broken seal, then the real letters fade in.
    const chars = el.querySelectorAll<HTMLElement>('.st-hero-name .st-ch');
    const rest = el.querySelectorAll('.st-hero-kicker, .st-hero-sub, .st-scroll-cue');
    gsap.set(chars, { opacity: 0, filter: 'blur(6px)' });
    gsap.set(rest, { opacity: 0, y: 14 });
    el.classList.add('is-in');
    const glow = getComputedStyle(el).getPropertyValue('--glow').trim() || '#ffd48a';
    const tl = gsap.timeline({ paused: true });
    tl.to(chars, { opacity: 1, filter: 'blur(0px)', duration: 1.1, ease: 'power2.out', stagger: 0.02 })
      .to(rest, { opacity: 1, y: 0, duration: 1, stagger: 0.15 }, 0.5);
    const id = window.setTimeout(() => nameDust(Array.from(el.querySelectorAll<HTMLElement>('.st-hero-name')), glow, () => { tl.play(); audio.sparkle(); }), 650);
    return () => { clearTimeout(id); tl.kill(); };
  }, [opened]);
  return (
    <section ref={ref} className="st-hero" data-pose="hero" aria-label={`${a}, ${b}`}>
      {s.kicker && <p className="st-hero-kicker">{s.kicker}</p>}
      <h1 className="st-hero-names">
        <Letters text={a} className="st-hero-name n1" />
        <span className="st-hero-and" aria-hidden="true">&amp;</span>
        <Letters text={b} className="st-hero-name n2" />
      </h1>
      {s.title && <p className="st-hero-title">{s.title}</p>}
      {s.subtitle && <p className="st-hero-sub">{s.subtitle}{s.date ? <><br />{s.date}</> : null}</p>}
      <p className="st-scroll-cue"><span>{ui(story.lang).scroll}</span><i aria-hidden="true" /></p>
    </section>
  );
}

/* ───────── Chapter: one memory ───────── */
export function Chapter({ s }: Props<'chapter'>) {
  const ref = useRef<HTMLElement>(null);
  useMotion(ref, (el, q) => {
    ScrollTrigger.create({ trigger: el, start: 'top 62%', once: true, onEnter: () => once(el, () => audio.chime(Math.floor(Math.random() * 8))) });
    gsap.from(q('.st-h2 .st-mask > span'), { yPercent: 108, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 70%' } });
    gsap.from(q('.st-meta, .st-ch-body p'), { opacity: 0, y: 22, duration: 1, ease: 'power3.out', stagger: 0.12, scrollTrigger: { trigger: el, start: 'top 66%' } });
    q('.st-frame').forEach((f, i) => {
      gsap.fromTo(f, { clipPath: 'inset(22% 14% 22% 14% round 4px)' }, { clipPath: 'inset(0% 0% 0% 0% round 4px)', ease: 'none', scrollTrigger: { trigger: f, start: 'top 95%', end: 'top 35%', scrub: 0.6 } });
      const img = f.querySelector('img');
      if (img) gsap.fromTo(img, { scale: 1.3, yPercent: -6 }, { scale: 1.06, yPercent: 6, ease: 'none', scrollTrigger: { trigger: f, start: 'top bottom', end: 'bottom top', scrub: true } });
      gsap.from(f.parentElement!.querySelector('figcaption'), { opacity: 0, x: i % 2 ? -12 : 12, duration: 1, scrollTrigger: { trigger: f, start: 'top 50%' } });
    });
  });
  const photos = s.photos ?? [];
  return (
    <section ref={ref} className={`st-chapter ${s.align === 'right' ? 'is-flip' : ''} ${photos.length ? '' : 'no-photos'}`} data-pose={s.artifact ?? 'small'}>
      <div className="st-ch-text">
        <p className="st-meta">{s.date && <span className="st-date">{s.date}</span>}{s.place && <span className="st-place">{s.place}</span>}</p>
        <h2 className="st-h2"><span className="st-mask"><span>{s.title}</span></span></h2>
        <div className="st-ch-body">{paras(s.text).map((p, i) => <p key={i}>{p}</p>)}</div>
      </div>
      {photos.length > 0 && (
        <div className={`st-ch-photos n${Math.min(photos.length, 3)}`}>
          {photos.slice(0, 3).map((p, i) => (
            <figure key={i} className={`st-fig f${i}`}>
              <div className="st-frame"><Img p={p} sizes="(max-width: 800px) 90vw, 45vw" /></div>
              {p.caption && <figcaption>{p.caption}</figcaption>}
            </figure>
          ))}
        </div>
      )}
    </section>
  );
}

/* ───────── Quote: words light up as you scroll ───────── */
export function Quote({ s }: Props<'quote'>) {
  const ref = useRef<HTMLElement>(null);
  useMotion(ref, (el, q) => {
    gsap.fromTo(q('.st-w'), { opacity: 0.12, filter: 'blur(3px)' }, { opacity: 1, filter: 'blur(0px)', stagger: 0.1, ease: 'none', scrollTrigger: { trigger: el, start: 'top 72%', end: 'center 42%', scrub: 0.5 } });
  });
  return (
    <section ref={ref} className="st-quote" data-pose={s.artifact ?? 'small'}>
      <blockquote>
        <p>{s.text.split(/\s+/).map((w, i) => <span key={i} className="st-w">{w} </span>)}</p>
        {s.by && <footer>{s.by}</footer>}
      </blockquote>
    </section>
  );
}

/* ───────── Polaroids: prints dropped on the table, tap to open ───────── */
const SPOTS = [[6, 8, -7], [36, 2, 4], [66, 10, -3], [14, 46, 5], [46, 42, -5], [74, 48, 7], [28, 70, -2], [58, 72, 3]];
export function Polaroids({ s, story }: Props<'polaroids'>) {
  const ref = useRef<HTMLElement>(null);
  const [open, setOpen] = useState<number | null>(null);
  useMotion(ref, (el, q) => {
    const tl = gsap.timeline({ scrollTrigger: { trigger: el.querySelector('.st-table'), start: 'top 72%' } });
    q('.st-print').forEach((p, i) => {
      tl.from(p, { y: -380, x: (i % 2 ? 1 : -1) * 120, rotation: (i % 2 ? 1 : -1) * 35, scale: 1.25, opacity: 0, duration: 1.1, ease: 'power3.out', onStart: () => once(p, () => audio.tick()) }, i * 0.16);
    });
    gsap.from(q('.st-poly-head > *'), { opacity: 0, y: 18, stagger: 0.12, duration: 1, scrollTrigger: { trigger: el, start: 'top 75%' } });
  });
  useEffect(() => {
    if (open === null) return;
    audio.whoosh();
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(null); if (e.key === 'ArrowRight') setOpen(o => o === null ? o : (o + 1) % s.photos.length); if (e.key === 'ArrowLeft') setOpen(o => o === null ? o : (o - 1 + s.photos.length) % s.photos.length); };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, [open, s.photos.length]);
  const t = ui(story.lang);
  return (
    <section ref={ref} className="st-polaroids" data-pose={s.artifact ?? 'hidden'}>
      {(s.title || s.text) && <div className="st-poly-head">{s.title && <h2 className="st-h2">{s.title}</h2>}{s.text && <p>{s.text}</p>}</div>}
      <div className="st-table">
        {s.photos.slice(0, 8).map((p, i) => {
          const [l, tp, r] = SPOTS[i];
          return (
            <button key={i} type="button" className="st-print" style={{ '--l': `${l}%`, '--t': `${tp}%`, '--r': `${r}deg` } as CSSProperties} onClick={() => setOpen(i)} aria-label={p.caption ?? t.openPhoto}>
              <span className="st-print-img"><Img p={p} sizes="(max-width: 800px) 45vw, 22vw" /></span>
              {p.caption && <span className="st-print-cap">{p.caption}</span>}
            </button>
          );
        })}
      </div>
      {open !== null && (
        <div className="st-lightbox" role="dialog" aria-modal="true" aria-label={s.photos[open].caption ?? t.openPhoto} onClick={() => setOpen(null)}>
          <figure onClick={e => e.stopPropagation()}>
            <Img p={s.photos[open]} />
            {s.photos[open].caption && <figcaption>{s.photos[open].caption}</figcaption>}
          </figure>
          <button type="button" className="st-lb-close" autoFocus onClick={() => setOpen(null)}>{t.close}</button>
        </div>
      )}
    </section>
  );
}

/* ───────── Film: pinned reel with letterbox, grain, light leaks and subtitles ───────── */
export function Film({ s }: Props<'film'>) {
  const ref = useRef<HTMLElement>(null);
  const n = s.frames.length;
  useMotion(ref, (el, q) => {
    const frames = q('.st-film-frame'), subs = q('.st-sub'), leak = el.querySelector('.st-film-leak');
    let last = -1;
    const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: el, start: 'top top', end: 'bottom bottom', scrub: 0.7,
      onUpdate: st => { const i = Math.min(n - 1, Math.floor(st.progress * n)); if (i !== last) { if (last !== -1 && stage.opened) audio.whoosh(); last = i; } } } });
    tl.fromTo(q('.st-bar'), { scaleY: 0 }, { scaleY: 1, duration: 0.25 }, 0);
    tl.fromTo(el.querySelector('.st-film-title'), { opacity: 0 }, { opacity: 1, duration: 0.2 }, 0.1);
    frames.forEach((f, i) => {
      if (i > 0) { tl.fromTo(f, { opacity: 0 }, { opacity: 1, duration: 0.18 }, i - 0.09); if (leak) tl.fromTo(leak, { opacity: 0 }, { opacity: 0.75, duration: 0.09, yoyo: true, repeat: 1 }, i - 0.09); }
      const img = f.querySelector('img'); if (img) tl.fromTo(img, { scale: 1.2, xPercent: i % 2 ? -3 : 3 }, { scale: 1.02, xPercent: 0, duration: 1.15 }, Math.max(0, i - 0.1));
      if (subs[i]) tl.fromTo(subs[i], { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.15 }, i + 0.08).to(subs[i], { opacity: 0, duration: 0.1 }, i + 0.85);
    });
    tl.to({}, { duration: 0.05 }, n);
  }, [n]);
  return (
    <section ref={ref} className="st-film" data-pose={s.artifact ?? 'hidden'} style={{ height: `${(n + 1) * 100}svh` }}>
      <div className="st-film-sticky">
        <div className="st-film-frames">
          {s.video
            ? <video className="st-film-video" src={s.video} autoPlay muted loop playsInline />
            : s.frames.map((f, i) => <div key={i} className="st-film-frame" style={{ zIndex: i }}><Img p={f.photo} sizes="100vw" /></div>)}
        </div>
        <div className="st-film-grain" aria-hidden="true" />
        <div className="st-film-leak" aria-hidden="true" />
        <div className="st-bar top" aria-hidden="true" /><div className="st-bar bottom" aria-hidden="true" />
        {s.title && <p className="st-film-title">{s.title}</p>}
        <div className="st-subs">{s.frames.map((f, i) => f.line ? <p key={i} className="st-sub">{f.line}</p> : <span key={i} className="st-sub" />)}</div>
      </div>
    </section>
  );
}

/* ───────── Letter: unfolds, then writes itself ───────── */
export function Letter({ s, story }: Props<'letter'>) {
  const ref = useRef<HTMLElement>(null);
  useMotion(ref, (el, q) => {
    const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: 'top 62%', onEnter: () => once(el, () => audio.paper()) } });
    tl.from(el.querySelector('.st-sheet'), { rotateX: 72, scaleY: 0.4, y: 120, opacity: 0, duration: 1.5, ease: 'power3.out', transformOrigin: '50% 0%' })
      .from(q('.st-crease'), { opacity: 0.9, duration: 1.4 }, 0.2)
      .from(q('.st-l-meta, .st-l-to'), { opacity: 0, duration: 0.8, stagger: 0.15 }, 0.9);
    q('.st-ink').forEach((p, i) => tl.fromTo(p, { '--reveal': '-20%' }, { '--reveal': '120%', duration: Math.min(2.6, 0.9 + (p.textContent?.length ?? 0) / 110), ease: 'power1.inOut' }, 1.2 + i * 0.9));
    tl.fromTo(el.querySelector('.st-l-from'), { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 1.4, ease: 'power2.inOut' }, '-=0.4')
      .from(el.querySelector('.st-wax'), { scale: 1.8, opacity: 0, rotate: -25, duration: 0.6, ease: 'back.out(2)', onStart: () => once(el.querySelector('.st-wax')!, () => audio.tick()) }, '-=0.3');
  });
  return (
    <section ref={ref} className="st-letter" data-pose={s.artifact ?? 'hidden'}>
      <article className="st-sheet">
        <i className="st-crease c1" aria-hidden="true" /><i className="st-crease c2" aria-hidden="true" />
        {(s.place || s.date) && <p className="st-l-meta">{[s.place, s.date].filter(Boolean).join(', ')}</p>}
        <p className="st-l-to">{s.to}</p>
        {paras(s.text).map((p, i) => <p key={i} className="st-ink">{p}</p>)}
        <p className="st-l-from">{s.from}</p>
        <span className="st-wax" aria-hidden="true">{story.monogram ?? story.couple.map(n => n[0]).join(' ')}</span>
      </article>
    </section>
  );
}

/* ───────── Counter: together for N days, live ───────── */
export function Counter({ s, story }: Props<'counter'>) {
  const ref = useRef<HTMLElement>(null);
  const daysRef = useRef<HTMLSpanElement>(null);
  const start = useMemo(() => new Date(s.since + 'T00:00:00').getTime(), [s.since]);
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => { setNow(Date.now()); const id = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(id); }, []);
  const diff = Math.max(0, (now ?? start) - start);
  const days = Math.floor(diff / 864e5), hours = Math.floor(diff / 36e5) % 24, mins = Math.floor(diff / 6e4) % 60, secs = Math.floor(diff / 1e3) % 60;
  const fmt = (n: number) => n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  const counted = useRef(false);
  useMotion(ref, el => {
    ScrollTrigger.create({ trigger: el, start: 'top 65%', once: true, onEnter: () => {
      const o = { v: 0 }; counted.current = false;
      gsap.to(o, { v: Math.floor((Date.now() - start) / 864e5), duration: 2.2, ease: 'power3.out', onUpdate: () => { if (daysRef.current) daysRef.current.textContent = fmt(Math.round(o.v)); }, onComplete: () => { counted.current = true; } });
      once(el, () => audio.sparkle());
    } });
    gsap.from(el.querySelectorAll('.st-c-before, .st-c-row, .st-c-after'), { opacity: 0, y: 16, stagger: 0.2, duration: 1, scrollTrigger: { trigger: el, start: 'top 65%' } });
  }, [start]);
  const t = ui(story.lang);
  return (
    <section ref={ref} className="st-counter" data-pose={s.artifact ?? 'small'}>
      {s.before && <p className="st-c-before">{s.before}</p>}
      <p className="st-c-days"><span ref={daysRef} suppressHydrationWarning>{fmt(days)}</span><span className="st-c-unit">{t.days}</span></p>
      <div className="st-c-row" suppressHydrationWarning>
        <span><b>{hours}</b>{t.hours}</span><span><b>{mins}</b>{t.minutes}</span><span><b>{secs.toString().padStart(2, '0')}</b>{t.seconds}</span>
      </div>
      {s.after && <p className="st-c-after">{s.after}</p>}
    </section>
  );
}

/* ───────── Sky: memories as a constellation ───────── */
export function Sky({ s, story }: Props<'sky'>) {
  const ref = useRef<HTMLElement>(null);
  const [active, setActive] = useState<number | null>(null);
  const n = s.stars.length;
  const pts = useMemo(() => s.stars.map((_, i) => {
    const t = n === 1 ? 0.5 : i / (n - 1);
    const jit = Math.sin(i * 12.9898) * 43758.5453; const j = jit - Math.floor(jit);
    return [+(90 + t * 820 + (j - 0.5) * 50).toFixed(1), +(300 - Math.sin(t * Math.PI * 1.6 + 0.4) * 150 + (j - 0.5) * 90).toFixed(1)];
  }), [s.stars, n]);
  const bg = useMemo(() => Array.from({ length: 140 }, (_, i) => { const a = Math.sin(i * 78.233) * 43758.5453, b = Math.sin(i * 39.425) * 12543.123; return [+((a - Math.floor(a)) * 1000).toFixed(1), +((b - Math.floor(b)) * 600).toFixed(1), +(((a * 7) % 1 + 1) % 1).toFixed(2)]; }), []);
  const d = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
  useMotion(ref, (el, q) => {
    const line = el.querySelector<SVGPathElement>('.st-sky-line'); const stars = q('.st-star');
    const len = line?.getTotalLength() ?? 1000;
    if (line) { line.style.strokeDasharray = `${len}`; line.style.strokeDashoffset = `${len}`; }
    gsap.set(stars, { scale: 0, opacity: 0 });
    const shown = new Set<number>();
    ScrollTrigger.create({ trigger: el, start: 'top 30%', end: 'bottom 85%', scrub: 0.6, onUpdate: st => {
      if (line) line.style.strokeDashoffset = `${len * (1 - st.progress)}`;
      stars.forEach((star, i) => {
        const at = n === 1 ? 0 : i / (n - 1) * 0.96;
        if (st.progress >= at && !shown.has(i)) { shown.add(i); gsap.to(star, { scale: 1, opacity: 1, duration: 0.7, ease: 'back.out(3)' }); if (stage.opened) audio.chime(i); }
        if (st.progress < at && shown.has(i)) { shown.delete(i); gsap.to(star, { scale: 0, opacity: 0, duration: 0.3 }); }
      });
    } });
    gsap.from(q('.st-sky-head > *'), { opacity: 0, y: 18, stagger: 0.15, duration: 1, scrollTrigger: { trigger: el, start: 'top 60%' } });
  }, [n]);
  const t = ui(story.lang);
  const pick = (i: number) => { setActive(active === i ? null : i); audio.chime(i + 3); };
  return (
    <section ref={ref} className="st-sky" data-pose={s.artifact ?? 'hidden'} style={{ height: `${160 + n * 12}svh` }}>
      <div className="st-sky-sticky">
        <div className="st-sky-head">{s.title && <h2 className="st-h2">{s.title}</h2>}{s.text && <p>{s.text}</p>}</div>
        <div className="st-sky-map">
          <svg viewBox="0 0 1000 600" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
            {bg.map(([x, y, o], i) => <circle key={i} cx={x} cy={y} r={+(o * 1.4 + 0.4).toFixed(2)} fill="currentColor" opacity={+(0.15 + o * 0.4).toFixed(2)} className={i % 7 === 0 ? 'st-twinkle' : undefined} />)}
            <path className="st-sky-line" d={d} fill="none" stroke="currentColor" strokeWidth="1.2" opacity=".55" />
          </svg>
          {s.stars.map((st, i) => (
            <button key={i} type="button" className={`st-star ${active === i ? 'is-on' : ''} ${pts[i][1] < 300 ? 'lab-below' : ''}`} style={{ left: `${pts[i][0] / 10}%`, top: `${pts[i][1] / 6}%` }}
              onClick={() => pick(i)} aria-expanded={active === i} aria-label={`${st.label}${st.date ? ', ' + st.date : ''}`}>
              <i aria-hidden="true" /><span className="st-star-lab">{st.label}</span>
            </button>
          ))}
        </div>
        <div className="st-sky-card" aria-live="polite">
          {active !== null ? (<><p className="st-sky-date">{s.stars[active].date}</p><p className="st-sky-title">{s.stars[active].label}</p>{s.stars[active].text && <p>{s.stars[active].text}</p>}</>) : <p className="st-sky-hint">{t.tapStar}</p>}
        </div>
      </div>
    </section>
  );
}

/* ───────── Finale ───────── */
export function Finale({ s, story, onReplay }: Props<'finale'> & { onReplay: () => void }) {
  const ref = useRef<HTMLElement>(null);
  useMotion(ref, (el, q) => {
    ScrollTrigger.create({ trigger: el, start: 'top 35%', once: true, onEnter: () => once(el, () => { stage.burst++; audio.sparkle(); }) });
    const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: 'top 40%' } });
    tl.from(q('.st-f-title .st-ch'), { yPercent: 100, opacity: 0, filter: 'blur(8px)', duration: 1.2, ease: 'expo.out', stagger: 0.035 })
      .from(q('.st-f-text, .st-f-sign, .st-ask, .st-replay'), { opacity: 0, y: 16, duration: 1, stagger: 0.25 }, 0.6);
  });
  return (
    <section ref={ref} className="st-finale" data-pose={s.artifact ?? 'center'}>
      <h2 className={`st-f-title${s.title.length > 18 ? ' is-long' : ''}`}><Letters text={s.title} /></h2>
      {s.text && <p className="st-f-text">{s.text}</p>}
      {s.signature && <p className="st-f-sign">{s.signature}</p>}
      {s.ask && <Ask ask={s.ask} />}
      <button type="button" className="st-replay" onClick={onReplay}>{ui(story.lang).replay}</button>
    </section>
  );
}

/** The answer: Yes sets the sky on fire; No (if there is one) shies away from the pointer and gives up after a few tries. */
function Ask({ ask }: { ask: NonNullable<Of<'finale'>['ask']> }) {
  const [said, setSaid] = useState(false);
  const [dodges, setDodges] = useState(0);
  const [off, setOff] = useState({ x: 0, y: 0 });
  const yesRef = useRef<HTMLButtonElement>(null);
  const afterRef = useRef<HTMLParagraphElement>(null);
  const caved = dodges >= 4;

  const yes = (e?: React.MouseEvent) => {
    const r = (e?.currentTarget as HTMLElement | undefined)?.getBoundingClientRect() ?? yesRef.current?.getBoundingClientRect();
    if (r) { stage.burstX = r.left + r.width / 2; stage.burstY = r.top + r.height / 2; }
    stage.burst++;
    if (!said) { stage.fireworks++; audio.fanfare(); navigator.vibrate?.([30, 60, 30, 60, 90]); }
    else audio.sparkle();
    setSaid(true);
  };
  useEffect(() => {
    if (!said || !afterRef.current) return;
    const tw = gsap.from(afterRef.current, { opacity: 0, y: 18, filter: 'blur(6px)', duration: 1.4, ease: 'power3.out' });
    return () => { tw.kill(); };
  }, [said]);
  const dodge = () => {
    if (caved) return;
    audio.tick();
    const a = Math.random() * Math.PI * 2, d = 90 + Math.random() * 70;
    setOff({ x: Math.max(-160, Math.min(160, Math.cos(a) * d)), y: Math.max(-70, Math.min(90, Math.sin(a) * d * 0.6)) });
    setDodges(n => n + 1);
  };

  return (
    <div className={`st-ask${said ? ' is-said' : ''}`}>
      <div className="st-ask-row">
        <button ref={yesRef} type="button" className="st-yes" onClick={yes}>
          <span>{ask.yes}</span>
        </button>
        {ask.no && !said && (
          <button type="button" className="st-no" style={{ transform: `translate(${off.x}px, ${off.y}px)` }}
            onPointerEnter={e => { if (e.pointerType === 'mouse') dodge(); }}
            onPointerDown={e => { if (!caved) { e.preventDefault(); dodge(); } }}
            onClick={e => { if (caved) yes(e); }}>
            {caved ? ask.yes : ask.no}
          </button>
        )}
      </div>
      {said && ask.after && <p ref={afterRef} className="st-ask-after">{ask.after}</p>}
    </div>
  );
}
