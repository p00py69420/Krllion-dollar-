/**
 * The opening moment: the couple's names gather out of glowing dust that bursts from the broken seal,
 * then the real letters fade in underneath and the dust drifts away.
 */
export function nameDust(letters: HTMLElement[], color: string, onSettle: () => void) {
  const W = window.innerWidth, H = window.innerHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  // 1. sample the letters' shapes
  const off = document.createElement('canvas'); off.width = W; off.height = H;
  const o = off.getContext('2d', { willReadFrequently: true })!;
  o.fillStyle = '#fff';
  let fontPx = 40;
  for (const el of letters) {
    const r = el.getBoundingClientRect(); if (r.bottom < 0 || r.top > H || !el.textContent?.trim()) continue;
    const cs = getComputedStyle(el); fontPx = parseFloat(cs.fontSize);
    o.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const m = o.measureText(el.textContent);
    const asc = m.fontBoundingBoxAscent || fontPx * 0.8, desc = m.fontBoundingBoxDescent || fontPx * 0.2;
    o.fillText(el.textContent, r.left + (r.width - m.width) / 2, r.top + (r.height - asc - desc) / 2 + asc);
  }
  const step = Math.max(2, Math.round(fontPx / 30));
  const data = o.getImageData(0, 0, W, H).data;
  const pts: number[] = [];
  for (let y = 0; y < H; y += step) for (let x = 0; x < W; x += step) if (data[(y * W + x) * 4 + 3] > 140) pts.push(x, y);
  const n = pts.length / 2;
  if (!n) { onSettle(); return; }

  // 2. one particle per sample, starting in a ring around the seal
  const cx = W / 2, cy = H / 2;
  const P = new Float32Array(n * 8); // sx sy tx ty delay size swirl life
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, rad = 20 + Math.random() * 90;
    P[i * 8] = cx + Math.cos(a) * rad; P[i * 8 + 1] = cy + Math.sin(a) * rad;
    P[i * 8 + 2] = pts[i * 2]; P[i * 8 + 3] = pts[i * 2 + 1];
    P[i * 8 + 4] = Math.random() * 0.45 + (pts[i * 2] / W) * 0.35;
    P[i * 8 + 5] = 0.6 + Math.random() * 1.3;
    P[i * 8 + 6] = (Math.random() - 0.5) * 2.4;
    P[i * 8 + 7] = Math.random();
  }
  const c = document.createElement('canvas'); c.className = 'st-dust'; c.width = W * dpr; c.height = H * dpr;
  c.setAttribute('aria-hidden', 'true');
  document.body.appendChild(c);
  const x = c.getContext('2d')!; x.scale(dpr, dpr);
  const t0 = performance.now(); let settled = false;
  const ease = (t: number) => 1 - Math.pow(1 - t, 4);
  const frame = (now: number) => {
    const t = (now - t0) / 1000;
    x.clearRect(0, 0, W, H); x.globalCompositeOperation = 'lighter'; x.fillStyle = color;
    const fade = t < 2.1 ? 1 : Math.max(0, 1 - (t - 2.1) / 0.9);
    for (let i = 0; i < n; i++) {
      const k = i * 8; const local = Math.min(1, Math.max(0, (t - P[k + 4]) / 1.25)); const e = ease(local);
      const sw = P[k + 6] * (1 - e) * 140;
      let px = P[k] + (P[k + 2] - P[k]) * e + Math.sin(e * Math.PI) * sw;
      let py = P[k + 1] + (P[k + 3] - P[k + 1]) * e - Math.sin(e * Math.PI) * Math.abs(sw) * 0.4;
      if (t > 2.1) { const d = t - 2.1; py -= d * d * 40 * (0.4 + P[k + 7]); px += Math.sin(d * 3 + P[k + 7] * 9) * d * 10; }
      const tw = 0.55 + 0.45 * Math.sin(t * 9 + P[k + 7] * 30);
      x.globalAlpha = (local > 0 ? 0.35 + 0.65 * e : 0.25) * tw * fade;
      const s = P[k + 5] * (local < 1 ? 1.4 : 1);
      x.fillRect(px - s / 2, py - s / 2, s, s);
    }
    if (!settled && t > 1.75) { settled = true; onSettle(); }
    if (t < 3.05) requestAnimationFrame(frame); else c.remove();
  };
  requestAnimationFrame(frame);
}
