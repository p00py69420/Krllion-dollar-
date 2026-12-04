'use client';
import { useEffect, useRef } from 'react';
import type { Theme } from '@/stories/types';
import { stage } from './stage';

type Kind = NonNullable<Theme['particles']>;
/** One particle. `t` = type: ambient, heart (burst), spark (trail/firework), rocket. */
type P = { t: 'amb' | 'heart' | 'spark' | 'rocket'; x: number; y: number; vx: number; vy: number; s: number; r: number; vr: number; a: number; life: number; max: number; seed: number; col: string };

/**
 * The 2D effects layer above the sky: ambient particles (embers, petals, snow, fireflies, lanterns),
 * a sparkle trail behind the cursor, little hearts where a finger taps, heart bursts and fireworks.
 */
export function Particles({ kind, glow, accent }: { kind: Kind; glow: string; accent: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current; if (!c) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const x = c.getContext('2d')!; let w = 0, h = 0, dpr = 1, raf = 0;
    let lastBurst = stage.burst, lastFw = stage.fireworks;
    const resize = () => { dpr = Math.min(window.devicePixelRatio || 1, 2); w = c.clientWidth; h = c.clientHeight; c.width = w * dpr; c.height = h * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0); };
    resize(); window.addEventListener('resize', resize);
    const palette = [glow, accent, '#ffffff', '#ffd1dc', glow];
    const lightPalette = [accent, accent, '#e0567a', '#d99a2b', '#7b5cd6']; // on a pale sky, light-on-light would vanish
    const skyLight = () => 0.299 * stage.skyTop[0] + 0.587 * stage.skyTop[1] + 0.114 * stage.skyTop[2] > 0.6;
    const base = (t: P['t'], px: number, py: number): P => ({ t, x: px, y: py, vx: 0, vy: 0, s: 1, r: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.04, a: 0, life: 0, max: 0, seed: Math.random() * 1000, col: glow });

    const spawnAmb = (initial: boolean): P => {
      const p = base('amb', Math.random() * w, 0);
      switch (kind) {
        case 'embers': p.y = initial ? Math.random() * h : h + 10; p.vy = -(0.25 + Math.random() * 0.6); p.s = 0.8 + Math.random() * 2.2; break;
        case 'lanterns': p.y = initial ? Math.random() * h : h + 40; p.vy = -(0.15 + Math.random() * 0.3); p.s = 6 + Math.random() * 10; break;
        case 'petals': p.y = initial ? Math.random() * h : -20; p.vy = 0.5 + Math.random() * 0.8; p.vx = 0.3 + Math.random() * 0.5; p.s = 6 + Math.random() * 7; break;
        case 'snow': p.y = initial ? Math.random() * h : -10; p.vy = 0.4 + Math.random() * 0.9; p.s = 1 + Math.random() * 3; break;
        case 'fireflies': p.y = Math.random() * h; p.s = 1.4 + Math.random() * 2; break;
      }
      return p;
    };
    const ambCount = kind === 'none' ? 0 : Math.round(Math.min(w * h / 26000, { embers: 46, petals: 26, snow: 70, fireflies: 34, lanterns: 14 }[kind]));
    const amb: P[] = Array.from({ length: ambCount }, () => spawnAmb(true));
    const fx: P[] = [];

    const hearts = (px: number, py: number, n: number, power: number) => {
      for (let i = 0; i < n && fx.length < 900; i++) {
        const p = base('heart', px, py); const ang = Math.random() * 6.28, sp = (1 + Math.random() * 5) * power;
        p.vx = Math.cos(ang) * sp; p.vy = Math.sin(ang) * sp - 2 * power; p.s = 4 + Math.random() * 6; p.max = 110 + Math.random() * 60;
        p.col = Math.random() < 0.7 ? accent : '#ffc2d1'; fx.push(p);
      }
    };
    const spark = (px: number, py: number, vx: number, vy: number, col: string, max: number, s = 1.6) => {
      if (fx.length > 1400) return; const p = base('spark', px, py); p.vx = vx; p.vy = vy; p.col = col; p.max = max; p.s = s; fx.push(p);
    };
    const rocket = (delay: number) => window.setTimeout(() => {
      const p = base('rocket', w * (0.15 + Math.random() * 0.7), h + 10);
      p.vy = -(h * 0.012 + Math.random() * 3); p.vx = (Math.random() - 0.5) * 1.5; p.max = 40 + Math.random() * 25; const pal = skyLight() ? lightPalette : palette; p.col = pal[Math.floor(Math.random() * pal.length)]; fx.push(p);
    }, delay);

    // cursor trail (mouse) and heart taps (touch)
    let lastMove = 0;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || !stage.opened) return; const now = performance.now(); if (now - lastMove < 16) return; lastMove = now;
      for (let i = 0; i < 2; i++) spark(e.clientX, e.clientY, (Math.random() - 0.5) * 1.2, (Math.random() - 0.2) * 1.2, Math.random() < 0.8 ? glow : '#ffffff', 34 + Math.random() * 20, 1 + Math.random() * 1.6);
    };
    const onDown = (e: PointerEvent) => { if (e.pointerType === 'mouse' || !stage.opened) return; hearts(e.clientX, e.clientY, 7, 0.55); };
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });

    // soft round glow sprites, one per colour; fading to the same colour at alpha 0 (fading to 'transparent' = black would leave grey rims)
    const sprites = new Map<string, HTMLCanvasElement>();
    const sprite = (col: string) => {
      let s = sprites.get(col); if (s) return s;
      s = document.createElement('canvas'); s.width = s.height = 64; const g2 = s.getContext('2d')!;
      const [r, g, b] = [1, 3, 5].map(i => parseInt(col.slice(i, i + 2), 16));
      const gr = g2.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, `rgba(${r},${g},${b},1)`); gr.addColorStop(0.25, `rgba(${r},${g},${b},.55)`); gr.addColorStop(1, `rgba(${r},${g},${b},0)`);
      g2.fillStyle = gr; g2.fillRect(0, 0, 64, 64); sprites.set(col, s); return s;
    };
    const glowDot = (px: number, py: number, rad: number, col: string, alpha: number) => {
      if (alpha <= 0.003) return; x.globalAlpha = Math.min(1, alpha); x.drawImage(sprite(col), px - rad, py - rad, rad * 2, rad * 2);
    };
    let t = 0;
    const frame = () => {
      raf = requestAnimationFrame(frame); t += 1;
      if (stage.burst !== lastBurst) { lastBurst = stage.burst; hearts(stage.burstX < 0 ? w / 2 : stage.burstX, stage.burstY < 0 ? h * 0.45 : stage.burstY, 70, 1); }
      if (stage.fireworks !== lastFw) { lastFw = stage.fireworks; for (let i = 0; i < 9; i++) rocket(i * 320 + Math.random() * 200); }
      x.clearRect(0, 0, w, h);
      const drift = stage.velocity * 0.02;
      for (let i = amb.length - 1; i >= 0; i--) {
        const p = amb[i]; const wob = Math.sin((t + p.seed) * 0.02); p.a = Math.min(1, p.a + 0.01);
        switch (kind) {
          case 'embers': p.x += wob * 0.4; p.y += p.vy - drift; glowDot(p.x, p.y, p.s * 5, glow, p.a * (0.5 + 0.5 * Math.sin((t + p.seed) * 0.08))); break;
          case 'lanterns': p.x += wob * 0.25; p.y += p.vy - drift * 0.5; glowDot(p.x, p.y, p.s * 3, glow, p.a * 0.35); x.globalAlpha = p.a * 0.9; x.fillStyle = '#ffd38a'; x.beginPath(); x.roundRect(p.x - p.s * 0.45, p.y - p.s * 0.6, p.s * 0.9, p.s * 1.2, p.s * 0.3); x.fill(); break;
          case 'petals': p.x += p.vx + wob * 0.8; p.y += p.vy - drift; p.r += p.vr; petal(x, p.x, p.y, p.s, p.r, Math.cos((t + p.seed) * 0.05), accent, p.a * 0.85); break;
          case 'snow': p.x += wob * 0.5; p.y += p.vy - drift; x.globalAlpha = p.a * 0.85; x.fillStyle = '#fff'; x.beginPath(); x.arc(p.x, p.y, p.s, 0, 6.28); x.fill(); break;
          case 'fireflies': p.x += Math.sin((t + p.seed) * 0.013) * 0.6; p.y += Math.cos((t + p.seed * 1.3) * 0.011) * 0.5 - drift * 0.3; glowDot(p.x, p.y, p.s * 7, glow, p.a * Math.max(0, Math.sin((t + p.seed) * 0.03)) * 0.9); break;
        }
        if (p.y < -60 || p.y > h + 60 || p.x < -60 || p.x > w + 60) amb[i] = spawnAmb(false);
      }
      const add: GlobalCompositeOperation = skyLight() ? 'source-over' : 'lighter';
      x.globalCompositeOperation = add;
      for (let i = fx.length - 1; i >= 0; i--) {
        const p = fx[i]; p.life++;
        if (p.t === 'heart') {
          p.vx *= 0.985; p.vy = p.vy * 0.985 + 0.05; p.x += p.vx; p.y += p.vy; p.r += 0.05;
          const a = 1 - p.life / p.max; if (a <= 0) { fx.splice(i, 1); continue; }
          x.globalCompositeOperation = 'source-over'; heart(x, p.x, p.y, p.s, Math.sin(p.r) * 0.4, p.col, a); x.globalCompositeOperation = add;
        } else if (p.t === 'rocket') {
          p.x += p.vx; p.y += p.vy; p.vy *= 0.975;
          spark(p.x, p.y, (Math.random() - 0.5) * 0.4, 0.6, add === 'lighter' ? '#ffe2b0' : p.col, 18, 1.2);
          if (p.life > p.max) {
            fx.splice(i, 1);
            const n = 90 + Math.floor(Math.random() * 50), pw = 4 + Math.random() * 3.5, ring = Math.random() < 0.35;
            for (let k = 0; k < n; k++) { const ang = (k / n) * 6.28 + Math.random() * 0.1; const sp = ring ? pw : pw * (0.3 + Math.random() * 0.8); spark(p.x, p.y, Math.cos(ang) * sp, Math.sin(ang) * sp, Math.random() < 0.15 && add === 'lighter' ? '#ffffff' : p.col, 75 + Math.random() * 45, 2.4); }
            if (Math.random() < 0.5) hearts(p.x, p.y, 8, 0.5);
            continue;
          }
          glowDot(p.x, p.y, 6, add === 'lighter' ? '#fff3d6' : p.col, 0.9);
        } else {
          p.vx *= 0.97; p.vy = p.vy * 0.97 + 0.035; p.x += p.vx; p.y += p.vy;
          const a = 1 - p.life / p.max; if (a <= 0) { fx.splice(i, 1); continue; }
          const flick = p.max > 60 && a < 0.4 ? (Math.random() < 0.5 ? 0.3 : 1) : 1;
          glowDot(p.x, p.y, p.s * 3, p.col, a * 0.9 * flick);
        }
      }
      x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1;
    };
    frame();
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', resize); window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerdown', onDown); };
  }, [kind, glow, accent]);
  return <canvas ref={ref} className="st-particles" aria-hidden="true" />;
}

function petal(x: CanvasRenderingContext2D, px: number, py: number, s: number, r: number, flip: number, col: string, a: number) {
  x.save(); x.translate(px, py); x.rotate(r); x.scale(Math.max(0.15, Math.abs(flip)), 1); x.globalAlpha = a;
  const g = x.createLinearGradient(0, -s, 0, s); g.addColorStop(0, '#ffd3dc'); g.addColorStop(1, col);
  x.fillStyle = g; x.beginPath(); x.moveTo(0, -s); x.bezierCurveTo(s * 0.9, -s * 0.6, s * 0.7, s * 0.8, 0, s); x.bezierCurveTo(-s * 0.7, s * 0.8, -s * 0.9, -s * 0.6, 0, -s); x.fill(); x.restore();
}
function heart(x: CanvasRenderingContext2D, px: number, py: number, s: number, r: number, col: string, a: number) {
  x.save(); x.translate(px, py); x.rotate(r); x.scale(s / 10, s / 10); x.globalAlpha = a; x.fillStyle = col;
  x.beginPath(); x.moveTo(0, 6); x.bezierCurveTo(-9, 0, -7, -8, 0, -4); x.bezierCurveTo(7, -8, 9, 0, 0, 6); x.fill(); x.restore();
}
