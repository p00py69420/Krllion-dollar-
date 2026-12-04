'use client';
import { useEffect, useRef } from 'react';
import type { Theme } from '@/stories/types';
import { stage } from './stage';

type Kind = NonNullable<Theme['particles']>;
type P = { x: number; y: number; vx: number; vy: number; s: number; r: number; vr: number; a: number; life: number; seed: number; burst?: boolean };

/** Ambient 2D particles over the sky (embers, petals, snow, fireflies, lanterns) and the finale burst. */
export function Particles({ kind, glow, accent }: { kind: Kind; glow: string; accent: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current; if (!c || kind === 'none') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const x = c.getContext('2d')!; let w = 0, h = 0, dpr = 1, raf = 0, lastBurst = stage.burst;
    const resize = () => { dpr = Math.min(window.devicePixelRatio || 1, 2); w = c.clientWidth; h = c.clientHeight; c.width = w * dpr; c.height = h * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0); };
    resize(); window.addEventListener('resize', resize);
    const count = Math.round(Math.min(w * h / 26000, { embers: 46, petals: 26, snow: 70, fireflies: 34, lanterns: 14, none: 0 }[kind]));
    const spawn = (initial: boolean, burst = false): P => {
      const p: P = { x: Math.random() * w, y: 0, vx: 0, vy: 0, s: 1, r: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.04, a: 0, life: 0, seed: Math.random() * 1000, burst };
      if (burst) { const ang = Math.random() * 6.28, sp = 2 + Math.random() * 6; p.x = w / 2; p.y = h * 0.45; p.vx = Math.cos(ang) * sp; p.vy = Math.sin(ang) * sp - 2; p.s = 4 + Math.random() * 6; return p; }
      switch (kind) {
        case 'embers': p.y = initial ? Math.random() * h : h + 10; p.vy = -(0.25 + Math.random() * 0.6); p.s = 0.8 + Math.random() * 2.2; break;
        case 'lanterns': p.y = initial ? Math.random() * h : h + 40; p.vy = -(0.15 + Math.random() * 0.3); p.s = 6 + Math.random() * 10; break;
        case 'petals': p.y = initial ? Math.random() * h : -20; p.vy = 0.5 + Math.random() * 0.8; p.vx = 0.3 + Math.random() * 0.5; p.s = 6 + Math.random() * 7; break;
        case 'snow': p.y = initial ? Math.random() * h : -10; p.vy = 0.4 + Math.random() * 0.9; p.s = 1 + Math.random() * 3; break;
        case 'fireflies': p.y = Math.random() * h; p.s = 1.4 + Math.random() * 2; break;
      }
      return p;
    };
    const ps: P[] = Array.from({ length: count }, () => spawn(true));
    const glowFill = (px: number, py: number, rad: number, col: string, alpha: number) => {
      const g = x.createRadialGradient(px, py, 0, px, py, rad); g.addColorStop(0, col); g.addColorStop(1, 'transparent');
      x.globalAlpha = alpha; x.fillStyle = g; x.beginPath(); x.arc(px, py, rad, 0, 6.28); x.fill();
    };
    let t = 0;
    const frame = () => {
      raf = requestAnimationFrame(frame); t += 1;
      if (stage.burst !== lastBurst) { lastBurst = stage.burst; for (let i = 0; i < 70; i++) ps.push(spawn(false, true)); }
      x.clearRect(0, 0, w, h);
      const drift = stage.velocity * 0.02;
      for (let i = ps.length - 1; i >= 0; i--) {
        const p = ps[i]; p.life++;
        if (p.burst) {
          p.vx *= 0.985; p.vy = p.vy * 0.985 + 0.05; p.x += p.vx; p.y += p.vy; p.r += 0.05;
          const a = Math.max(0, 1 - p.life / 160);
          if (a <= 0) { ps.splice(i, 1); continue; }
          heart(x, p.x, p.y, p.s, p.r * 0.3, accent, a); continue;
        }
        const wob = Math.sin((t + p.seed) * 0.02);
        p.a = Math.min(1, p.a + 0.01);
        switch (kind) {
          case 'embers': p.x += wob * 0.4; p.y += p.vy - drift; glowFill(p.x, p.y, p.s * 5, glow, p.a * (0.5 + 0.5 * Math.sin((t + p.seed) * 0.08))); break;
          case 'lanterns': p.x += wob * 0.25; p.y += p.vy - drift * 0.5; glowFill(p.x, p.y, p.s * 3, glow, p.a * 0.35); x.globalAlpha = p.a * 0.9; x.fillStyle = '#ffd38a'; rr(x, p.x - p.s * 0.45, p.y - p.s * 0.6, p.s * 0.9, p.s * 1.2, p.s * 0.3); break;
          case 'petals': p.x += p.vx + wob * 0.8; p.y += p.vy - drift; p.r += p.vr; petal(x, p.x, p.y, p.s, p.r, Math.cos((t + p.seed) * 0.05), accent, p.a * 0.85); break;
          case 'snow': p.x += wob * 0.5; p.y += p.vy - drift; x.globalAlpha = p.a * 0.85; x.fillStyle = '#fff'; x.beginPath(); x.arc(p.x, p.y, p.s, 0, 6.28); x.fill(); break;
          case 'fireflies': p.x += Math.sin((t + p.seed) * 0.013) * 0.6; p.y += Math.cos((t + p.seed * 1.3) * 0.011) * 0.5 - drift * 0.3; glowFill(p.x, p.y, p.s * 7, glow, p.a * Math.max(0, Math.sin((t + p.seed) * 0.03)) * 0.9); break;
        }
        if (p.y < -60 || p.y > h + 60 || p.x < -60 || p.x > w + 60) ps[i] = spawn(false);
      }
      x.globalAlpha = 1;
    };
    frame();
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', resize); };
  }, [kind, glow, accent]);
  return <canvas ref={ref} className="st-particles" aria-hidden="true" />;
}

function rr(x: CanvasRenderingContext2D, l: number, t: number, w: number, h: number, r: number) { x.beginPath(); x.roundRect(l, t, w, h, r); x.fill(); }
function petal(x: CanvasRenderingContext2D, px: number, py: number, s: number, r: number, flip: number, col: string, a: number) {
  x.save(); x.translate(px, py); x.rotate(r); x.scale(Math.max(0.15, Math.abs(flip)), 1); x.globalAlpha = a;
  const g = x.createLinearGradient(0, -s, 0, s); g.addColorStop(0, '#ffd3dc'); g.addColorStop(1, col);
  x.fillStyle = g; x.beginPath(); x.moveTo(0, -s); x.bezierCurveTo(s * 0.9, -s * 0.6, s * 0.7, s * 0.8, 0, s); x.bezierCurveTo(-s * 0.7, s * 0.8, -s * 0.9, -s * 0.6, 0, -s); x.fill(); x.restore();
}
function heart(x: CanvasRenderingContext2D, px: number, py: number, s: number, r: number, col: string, a: number) {
  x.save(); x.translate(px, py); x.rotate(r); x.scale(s / 10, s / 10); x.globalAlpha = a; x.fillStyle = col;
  x.beginPath(); x.moveTo(0, 6); x.bezierCurveTo(-9, 0, -7, -8, 0, -4); x.bezierCurveTo(7, -8, 9, 0, 0, 6); x.fill(); x.restore();
}
