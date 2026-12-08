'use client';
import dynamic from 'next/dynamic';
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import type { Story } from '@/stories/types';
import { audio } from './audio';
import { rgb01, stage } from './stage';
import { ui } from './ui';
import { Particles } from './Particles';
import { Chapter, Counter, Film, Finale, Hero, Letter, Polaroids, Quote, Sky } from './sections';
import './story.css';

gsap.registerPlugin(ScrollTrigger);
const Scene = dynamic(() => import('./Scene'), { ssr: false });

const hex = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a: string, b: string, t: number) => { const A = hex(a), B = hex(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`; };
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export function StoryPage({ story, fontClass, fontStyle }: { story: Story; fontClass: string; fontStyle: CSSProperties }) {
  const root = useRef<HTMLDivElement>(null);
  const lenis = useRef<Lenis | null>(null);
  const [opened, setOpened] = useState(false);
  const [gateGone, setGateGone] = useState(false);
  const [loaded, setLoaded] = useState(0); // 0..1, photos decoded behind the seal
  const wantOpen = useRef(false);
  const th = story.theme;
  const t = ui(story.lang);

  const vars = useMemo(() => ({
    ...fontStyle,
    '--accent': th.accent, '--glow': th.glow, '--paper': th.paper, '--paper-ink': th.paperInk,
    '--sky-top': th.sky[0].top, '--sky-bottom': th.sky[0].bottom, '--ink': th.sky[0].ink,
    '--gate-top': th.sky[0].top, '--gate-bottom': th.sky[0].bottom, '--gate-ink': th.sky[0].ink,
    '--grain': String(th.grain ?? 0.5)
  }) as CSSProperties, [th, fontStyle]);

  /* Smooth scroll, the sky that changes with the page, and which pose the 3D artifact takes. */
  useEffect(() => {
    const el = root.current; if (!el) return;
    stage.reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    stage.opened = false; stage.pose = 'hidden';
    document.documentElement.classList.add('st-html', 'st-locked');
    window.scrollTo(0, 0);
    let l: Lenis | null = null;
    const raf = (time: number) => l?.raf(time * 1000);
    if (!stage.reduced) {
      l = new Lenis({ lerp: 0.085, wheelMultiplier: 0.9, touchMultiplier: 1.4 });
      l.on('scroll', (e: Lenis) => { ScrollTrigger.update(); stage.velocity = e.velocity; });
      gsap.ticker.add(raf); gsap.ticker.lagSmoothing(0);
      l.stop();
      lenis.current = l;
    }
    const stops = th.sky;
    const paint = (p: number) => {
      stage.progress = p;
      const f = p * (stops.length - 1), i = Math.min(stops.length - 2, Math.floor(f)), k = f - i;
      const a = stops[i], b = stops[i + 1] ?? a;
      el.style.setProperty('--sky-top', mix(a.top, b.top, k));
      el.style.setProperty('--sky-bottom', mix(a.bottom, b.bottom, k));
      el.style.setProperty('--ink', mix(a.ink, b.ink, smooth(0.38, 0.62, k)));
      el.style.setProperty('--progress', String(p));
      const A = rgb01(a.top), B = rgb01(b.top), C = rgb01(a.bottom), D = rgb01(b.bottom);
      for (let j = 0; j < 3; j++) { stage.skyTop[j] = A[j] + (B[j] - A[j]) * k; stage.skyBottom[j] = C[j] + (D[j] - C[j]) * k; }
    };
    paint(0);
    const sky = ScrollTrigger.create({ trigger: el.querySelector('.st-main'), start: 'top top', end: 'bottom bottom', onUpdate: s => paint(s.progress) });
    const poses = gsap.utils.toArray<HTMLElement>('[data-pose]', el).map(sec => ScrollTrigger.create({
      trigger: sec, start: 'top 55%', end: 'bottom 55%',
      onToggle: s => { if (s.isActive) stage.pose = sec.dataset.pose as typeof stage.pose; }
    }));
    const refresh = () => ScrollTrigger.refresh();
    document.fonts?.ready.then(refresh);
    window.addEventListener('load', refresh);
    return () => {
      sky.kill(); poses.forEach(p => p.kill());
      if (l) { gsap.ticker.remove(raf); l.destroy(); }
      window.removeEventListener('load', refresh);
      document.documentElement.classList.remove('st-html', 'st-locked');
    };
  }, [th.sky]);

  /* Decode every photo while the seal is still closed, so nothing pops in during the story. Gives up waiting after 7 s. */
  const photoCount = useMemo(() => photoSources(story).length, [story]);
  useEffect(() => {
    const srcs = photoSources(story);
    if (!srcs.length) return;
    let done = 0, live = true;
    const tick = () => { done++; if (live) setLoaded(l => Math.max(l, done / srcs.length)); };
    srcs.forEach(src => { const im = new Image(); im.decoding = 'async'; im.src = src; im.decode().then(tick, tick); });
    const give = window.setTimeout(() => live && setLoaded(1), 7000);
    return () => { live = false; clearTimeout(give); };
  }, [story]);
  const progress = photoCount ? loaded : 1;
  const ready = progress >= 1;

  const open = useCallback(() => {
    if (opened) return;
    audio.start(story.music); // inside the click, or the browser keeps it muted
    if (!ready) { wantOpen.current = true; audio.tick(); return; }
    navigator.vibrate?.([14, 50, 22]);
    audio.seal();
    setOpened(true);
    stage.opened = true;
    stage.pose = 'hero';
    const el = root.current!;
    const tl = gsap.timeline({ onComplete: () => { setGateGone(true); document.documentElement.classList.remove('st-locked'); lenis.current?.start(); ScrollTrigger.refresh(); } });
    if (stage.reduced) { tl.to(el.querySelector('.st-gate'), { opacity: 0, duration: 0.4 }); return; }
    tl.to(el.querySelectorAll('.st-seal-half.l'), { x: -46, rotate: -16, opacity: 0, duration: 0.9, ease: 'power3.in' }, 0.05)
      .to(el.querySelectorAll('.st-seal-half.r'), { x: 46, rotate: 16, opacity: 0, duration: 0.9, ease: 'power3.in' }, 0.05)
      .to(el.querySelectorAll('.st-gate-copy'), { opacity: 0, y: 12, duration: 0.5 }, 0)
      .add(() => audio.whoosh(), 0.45)
      .to(el.querySelector('.st-gate-half.top'), { yPercent: -101, duration: 1.5, ease: 'expo.inOut' }, 0.45)
      .to(el.querySelector('.st-gate-half.bottom'), { yPercent: 101, duration: 1.5, ease: 'expo.inOut' }, 0.45);
  }, [opened, ready, story.music]);
  useEffect(() => { if (ready && wantOpen.current) { wantOpen.current = false; open(); } }, [ready, open]);

  const replay = () => { audio.whoosh(); if (lenis.current) lenis.current.scrollTo(0, { duration: 3.2 }); else window.scrollTo({ top: 0, behavior: 'smooth' }); };

  const monogram = story.monogram ?? story.couple.map(n => n[0]).join(' ');

  return (
    <div ref={root} className={`story ${fontClass} ${opened ? 'is-open' : ''}`} style={vars} lang={story.lang}>
      <div className="st-sky-bg" aria-hidden="true" />
      {th.leaks && <div className="st-leaks" aria-hidden="true"><i /><i /></div>}
      <Scene artifact={story.artifact} glow={th.glow} />
      <Particles kind={th.particles ?? 'none'} glow={th.glow} accent={th.accent} />

      <main className="st-main" aria-hidden={!opened}>
        {story.sections.map((s, i) => {
          const k = `${s.type}-${i}`;
          switch (s.type) {
            case 'hero': return <Hero key={k} s={s} story={story} opened={opened} />;
            case 'chapter': return <Chapter key={k} s={s} story={story} opened={opened} />;
            case 'quote': return <Quote key={k} s={s} story={story} opened={opened} />;
            case 'polaroids': return <Polaroids key={k} s={s} story={story} opened={opened} />;
            case 'film': return <Film key={k} s={s} story={story} opened={opened} />;
            case 'letter': return <Letter key={k} s={s} story={story} opened={opened} />;
            case 'counter': return <Counter key={k} s={s} story={story} opened={opened} />;
            case 'sky': return <Sky key={k} s={s} story={story} opened={opened} />;
            case 'finale': return <Finale key={k} s={s} story={story} opened={opened} onReplay={replay} />;
          }
        })}
      </main>

      <div className="st-grain" aria-hidden="true" />
      <div className="st-vignette" aria-hidden="true" />
      <div className="st-progress" aria-hidden="true" />
      {opened && <SoundButton label={[t.soundOff, t.soundOn]} title={story.music?.title} />}

      {!gateGone && (
        <div className="st-gate" role="dialog" aria-modal="true" aria-label={story.intro.line}>
          <div className="st-gate-half top" /><div className="st-gate-half bottom" />
          <div className="st-gate-center">
            <p className="st-gate-copy st-gate-to">{story.couple[0]}</p>
            <button type="button" className={`st-seal${ready ? ' is-ready' : ''}`} onClick={open} aria-label={story.intro.button ?? t.open} aria-busy={!ready} autoFocus>
              <svg className="st-seal-load" viewBox="0 0 100 100" aria-hidden="true">
                <circle cx="50" cy="50" r="48" pathLength={1} style={{ strokeDashoffset: 1 - progress }} />
              </svg>
              <WaxSeal text={monogram} />
            </button>
            <p className="st-gate-copy st-gate-line">{story.intro.line}</p>
            <button type="button" className="st-gate-copy st-gate-btn" onClick={open} tabIndex={-1}>{story.intro.button ?? t.open}</button>
          </div>
        </div>
      )}
      {story.css && <style>{story.css}</style>}
    </div>
  );
}

/** Every image the story will show, so they can be decoded before the seal opens. */
function photoSources(story: Story): string[] {
  const out = new Set<string>();
  const walk = (v: unknown) => {
    if (typeof v === 'string') { if (/\.(webp|jpe?g|png|avif|gif)(\?.*)?$/i.test(v)) out.add(v); }
    else if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === 'object') Object.values(v).forEach(walk);
  };
  walk(story.sections);
  return [...out];
}

function SoundButton({ label, title }: { label: [string, string]; title?: string }) {
  const muted = useSyncExternalStore(cb => audio.subscribe(cb), () => audio.muted, () => false);
  return (
    <button type="button" className={`st-sound ${muted ? 'is-muted' : ''}`} onClick={() => audio.toggleMute()} aria-pressed={!muted} aria-label={muted ? label[1] : label[0]}>
      <span className="st-eq" aria-hidden="true"><i /><i /><i /><i /></span>
      {title && <span className="st-sound-title">{title}</span>}
    </button>
  );
}

/** A wax seal: irregular rim, pressed ring, monogram. Drawn twice and clipped along a crack so it can break. */
function WaxSeal({ text }: { text: string }) {
  const rim = useMemo(() => {
    const n = 30; const pts = Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; const r = 86 + Math.sin(i * 7.3) * 4 + Math.cos(i * 3.1) * 3; return [100 + Math.cos(a) * r, 100 + Math.sin(a) * r]; });
    return pts.map((p, i) => { const q = pts[(i + 1) % n]; const m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; return `${i ? '' : `M${m[0].toFixed(1)} ${m[1].toFixed(1)}`} Q${q[0].toFixed(1)} ${q[1].toFixed(1)} ${((q[0] + pts[(i + 2) % n][0]) / 2).toFixed(1)} ${((q[1] + pts[(i + 2) % n][1]) / 2).toFixed(1)}`; }).join(' ') + 'Z';
  }, []);
  const crack = 'M104 0 L96 38 L108 70 L94 104 L106 136 L97 170 L103 200';
  const body = (
    <>
      <path d={rim} fill="var(--accent)" />
      <path d={rim} fill="url(#seal-shine)" />
      <circle cx="100" cy="100" r="60" fill="none" stroke="rgba(0,0,0,.28)" strokeWidth="5" />
      <circle cx="100" cy="100" r="60" fill="none" stroke="rgba(255,255,255,.18)" strokeWidth="1.5" transform="translate(-1.5 -1.5)" />
      <text x="100" y="112" textAnchor="middle" className="st-seal-text">{text}</text>
    </>
  );
  return (
    <svg viewBox="0 0 200 200" width="200" height="200" aria-hidden="true">
      <defs>
        <radialGradient id="seal-shine" cx=".35" cy=".3" r=".8"><stop offset="0" stopColor="#fff" stopOpacity=".35" /><stop offset=".45" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".35" /></radialGradient>
        <clipPath id="seal-l"><path d={`M0 0 ${crack.replace('M', 'L')} L0 200Z`} /></clipPath>
        <clipPath id="seal-r"><path d={`M200 0 ${crack.replace('M', 'L')} L200 200Z`} /></clipPath>
      </defs>
      <g className="st-seal-half l" clipPath="url(#seal-l)">{body}</g>
      <g className="st-seal-half r" clipPath="url(#seal-r)">{body}</g>
    </svg>
  );
}
