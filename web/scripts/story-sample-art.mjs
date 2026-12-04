// Painted sample "photos" for the example stories (no stock images, no real people).
// Each scene is layered SVG: sky, glow, clouds, hills with atmospheric depth, mist, a couple in silhouette, grain.
// Run: node scripts/story-sample-art.mjs   → public/stories/<slug>/*.webp
import sharp from 'sharp';
import fs from 'fs';
import path from 'path';

const W = 1600, H = 1067;
const OUT = path.join(process.cwd(), 'public', 'stories');

function rnd(seed) { let s = seed >>> 0 || 1; return () => ((s = Math.imul(s ^ (s >>> 15), 2246822507) ^ Math.imul(s ^ (s >>> 13), 3266489909)), (s >>>= 0) / 4294967296); }
const mix = (a, b, t) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); const A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };

function ridge(seed, base, amp, rough, col, opts = {}) {
  const r = rnd(seed); const n = opts.smooth ? 5 : 9; let d = `M0 ${H} L0 ${base * H}`; let prev = base;
  for (let i = 1; i <= n; i++) {
    const x = (W * i) / n, cx = (W * (i - 0.5)) / n;
    const y = base - amp * (opts.smooth ? 0.6 + r() * 0.6 : r() * 1.2) + (r() - 0.5) * rough;
    d += ` Q${cx.toFixed(0)} ${((prev + y) / 2 - amp * 0.35 * r()) * H} ${x.toFixed(0)} ${(y * H).toFixed(0)}`; prev = y;
  }
  return `<path d="${d} L${W} ${H} Z" fill="${col}"${opts.blur ? ` filter="url(#b${opts.blur})"` : ''}/>`;
}

function couple(x, y, s, col, pose = 'hold') {
  const man = `<circle cx="0" cy="-88" r="8"/><rect x="-3" y="-82" width="6" height="7"/><path d="M-11 -77 Q-13 -60 -9 -45 L-8 0 L-2 0 L0 -36 L2 0 L8 0 L9 -45 Q13 -60 11 -77 Q0 -81 -11 -77Z"/><path d="M-10 -74 Q-14 -60 -12 -46" stroke="${col}" stroke-width="5" stroke-linecap="round" fill="none"/>`;
  const womanArm = pose === 'umbrella' ? '' : `<path d="M-7 -67 Q-12 -55 -15 -45" stroke="${col}" stroke-width="4.4" stroke-linecap="round" fill="none"/>`;
  const woman = `<circle cx="0" cy="-81" r="7.4"/><path d="M-7.6 -84 Q-10 -70 -9 -60 L-3 -66 Z M7.6 -84 Q10 -70 9 -60 L3 -66Z"/><path d="M-7 -71 Q-10 -52 -7 -43 L-15 -7 Q0 -3 15 -7 L7 -43 Q10 -52 7 -71 Q0 -75 -7 -71Z"/><rect x="-5" y="-9" width="3" height="9"/><rect x="2" y="-9" width="3" height="9"/><path d="M7 -67 Q11 -58 9 -46" stroke="${col}" stroke-width="4.4" stroke-linecap="round" fill="none"/>${womanArm}`;
  const manArm = pose === 'umbrella'
    ? `<path d="M10 -74 Q16 -86 16 -104" stroke="${col}" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M16 -104 L16 -126" stroke="${col}" stroke-width="2"/><path d="M-26 -116 Q16 -150 58 -116 Q48 -120 37 -114 Q27 -121 16 -114 Q5 -121 -5 -114 Q-16 -120 -26 -116Z"/>`
    : `<path d="M10 -74 Q15 -60 17 -46" stroke="${col}" stroke-width="5" stroke-linecap="round" fill="none"/>`;
  const lean = pose === 'lean' ? ' rotate(-6 0 0)' : '';
  return `<g transform="translate(${x} ${y}) scale(${s})" fill="${col}"><g>${man}${manArm}</g><g transform="translate(31 0)${lean}">${woman}</g></g>`;
}

function ger(x, y, s, glow) {
  return `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="0" cy="6" rx="112" ry="13" fill="#000" opacity=".18"/><rect x="-90" y="-60" width="180" height="64" rx="8" fill="#efe6d8"/><path d="M-100 -56 Q0 -128 100 -56Z" fill="#e4d9c6"/><rect x="-90" y="-36" width="180" height="7" fill="#a8463f"/><rect x="-90" y="-14" width="180" height="5" fill="#a8463f" opacity=".7"/><rect x="-17" y="-40" width="34" height="44" rx="3" fill="${glow ? '#ffc766' : '#b8503b'}"/>${glow ? `<circle cx="0" cy="-18" r="120" fill="url(#warm)"/>` : ''}<rect x="-13" y="-110" width="26" height="9" rx="3" fill="#d8ccb6"/></g>`;
}

function scene(o) {
  const r = rnd(o.seed);
  const [s0, s1, s2] = o.sky;
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${s0}"/><stop offset=".62" stop-color="${s1}"/><stop offset="1" stop-color="${s2}"/></linearGradient>
<radialGradient id="glow"><stop offset="0" stop-color="${o.glowCol || '#fff3d6'}" stop-opacity=".95"/><stop offset=".25" stop-color="${o.glowCol || '#fff3d6'}" stop-opacity=".45"/><stop offset="1" stop-color="${o.glowCol || '#fff3d6'}" stop-opacity="0"/></radialGradient>
<radialGradient id="warm"><stop offset="0" stop-color="#ffcc70" stop-opacity=".55"/><stop offset="1" stop-color="#ffcc70" stop-opacity="0"/></radialGradient>
<radialGradient id="vig" cx=".5" cy=".48" r=".78"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="${o.vig ?? 0.42}"/></radialGradient>
<filter id="b2"><feGaussianBlur stdDeviation="2"/></filter><filter id="b6"><feGaussianBlur stdDeviation="6"/></filter><filter id="b18"><feGaussianBlur stdDeviation="18"/></filter><filter id="b40"><feGaussianBlur stdDeviation="40"/></filter>
<filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="${o.seed}"/><feColorMatrix values="0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  0 0 0 .5 0"/></filter>
</defs><rect width="${W}" height="${H}" fill="url(#sky)"/>`;
  if (o.aurora) for (let k = 0; k < 4; k++) svg += `<path d="M${-100 + k * 60} ${H * (0.18 + k * 0.05)} Q${W * 0.35} ${H * (0.02 + k * 0.06)} ${W * 0.6} ${H * (0.25 + k * 0.03)} T${W + 100} ${H * (0.12 + k * 0.05)}" stroke="${k % 2 ? '#7de8c8' : '#9be8ff'}" stroke-width="${70 - k * 12}" fill="none" opacity="${0.22 - k * 0.03}" filter="url(#b40)"/>`;
  if (o.milky) { svg += `<ellipse cx="${W * 0.55}" cy="${H * 0.3}" rx="${W * 0.62}" ry="${H * 0.09}" transform="rotate(-24 ${W * 0.55} ${H * 0.3})" fill="#c9c2ff" opacity=".16" filter="url(#b40)"/>`; for (let k = 0; k < 260; k++) { const t = r(); const x = W * (t * 1.2 - 0.1); const y = H * 0.3 - (x - W * 0.55) * 0.45 + (r() - 0.5) * H * 0.16; svg += `<circle cx="${x}" cy="${y}" r="${r() * 1.3 + 0.3}" fill="#fff" opacity="${0.25 + r() * 0.6}"/>`; } }
  if (o.stars) for (let k = 0; k < o.stars; k++) { const big = r() > 0.96; svg += `<circle cx="${r() * W}" cy="${r() * H * 0.62}" r="${big ? 2.4 : r() * 1.6 + 0.4}" fill="#fff" opacity="${0.3 + r() * 0.7}"${big ? ' filter="url(#b2)"' : ''}/>`; }
  if (o.sun) { const [x, y, rad, c] = o.sun; svg += `<circle cx="${x * W}" cy="${y * H}" r="${rad * W * 6}" fill="url(#glow)" opacity=".75"/><circle cx="${x * W}" cy="${y * H}" r="${rad * W}" fill="${c}"/>`; }
  if (o.moon) { const [x, y, rad] = o.moon; svg += `<circle cx="${x * W}" cy="${y * H}" r="${rad * W * 7}" fill="url(#glow)" opacity=".35"/><circle cx="${x * W}" cy="${y * H}" r="${rad * W}" fill="#f6f0dc"/><circle cx="${x * W - rad * W * 0.3}" cy="${y * H + rad * W * 0.2}" r="${rad * W * 0.18}" fill="#e3dcc4"/><circle cx="${x * W + rad * W * 0.35}" cy="${y * H - rad * W * 0.3}" r="${rad * W * 0.12}" fill="#e3dcc4"/>`; }
  if (o.sun && !o.noRays) { const [x, y] = o.sun; let rays = ''; for (let k = 0; k < 9; k++) { const a = -Math.PI / 2 + (k - 4) * 0.34 + (r() - 0.5) * 0.2, len = W * (0.5 + r() * 0.5), wd = 0.025 + r() * 0.04; rays += `<path d="M${x * W} ${y * H} L${x * W + Math.cos(a - wd) * len} ${y * H + Math.sin(a - wd) * len * 1.6} L${x * W + Math.cos(a + wd) * len} ${y * H + Math.sin(a + wd) * len * 1.6}Z"/>`; } svg += `<g fill="${o.glowCol || '#fff3d6'}" opacity=".09" filter="url(#b18)">${rays}</g>`; }
  { const hz = (o.hillBase?.[0] ?? o.city?.y ?? o.water?.y ?? 0.7); svg += `<rect y="${H * (hz - 0.12)}" width="${W}" height="${H * 0.2}" fill="${s2}" opacity=".2" filter="url(#b40)"/>`; }
  if (o.clouds) for (let k = 0; k < o.clouds; k++) { const y = H * (0.12 + r() * 0.35), x = r() * W; svg += `<ellipse cx="${x}" cy="${y}" rx="${180 + r() * 260}" ry="${22 + r() * 30}" fill="${o.cloudCol || '#fff'}" opacity="${0.18 + r() * 0.3}" filter="url(#b18)"/>`; }
  if (o.city) { const fb = H * (o.city.y - 0.03); let far = ''; for (let x = -20; x < W; x += 20 + r() * 40) { const w = 30 + r() * 60, h = 30 + r() * o.city.h * 1.25; far += `<rect x="${x}" y="${fb - h}" width="${w}" height="${h + H}"/>`; if (r() > 0.85) far += `<rect x="${x + w / 2 - 2}" y="${fb - h - 40}" width="4" height="40"/>`; } svg += `<g fill="${mix(o.city.col, s2, 0.55)}" filter="url(#b2)">${far}</g><rect y="${fb - o.city.h}" width="${W}" height="${o.city.h * 1.2}" fill="url(#warm)" opacity=".25" filter="url(#b40)"/>`; }
  if (o.city) { const base = H * o.city.y; svg += `<rect y="${base}" width="${W}" height="${H - base}" fill="${o.city.col}"/>`; for (let x = -20; x < W; x += 30 + r() * 60) { const w = 40 + r() * 80, h = 40 + r() * o.city.h; svg += `<rect x="${x}" y="${base - h}" width="${w}" height="${h + H}" fill="${o.city.col}"/>`; for (let wy = base - h + 12; wy < base - 8; wy += 16) for (let wx = x + 8; wx < x + w - 8; wx += 14) if (r() > 0.55) svg += `<rect x="${wx}" y="${wy}" width="6" height="8" fill="${['#ffd88a', '#ffe9b8', '#f7b267'][(wx + wy) % 3 | 0]}" opacity="${0.5 + r() * 0.5}"/>`; if (o.city.roofs && r() > 0.5) svg += `<path d="M${x - 4} ${base - h} L${x + w / 2} ${base - h - 30} L${x + w + 4} ${base - h}Z" fill="${o.city.col}"/><rect x="${x + w * 0.7}" y="${base - h - 34}" width="8" height="24" fill="${o.city.col}"/>`; } }
  if (o.hills) o.hills.forEach((c, k) => { const far = o.hills.length - 1 - k; svg += ridge(o.seed * 10 + k, o.hillBase[k], o.hillAmp?.[k] ?? 0.09 - 0.015 * k, 0.03, c, { smooth: o.smooth, blur: far >= 2 ? 6 : far === 1 ? 2 : 0 }); if (o.mist && k < o.hills.length - 1) svg += `<rect y="${H * (o.hillBase[k] - 0.02)}" width="${W}" height="${H * 0.08}" fill="${o.mist}" opacity=".35" filter="url(#b18)"/>`; });
  if (o.water) { const y0 = H * o.water.y; svg += `<rect y="${y0}" width="${W}" height="${H - y0}" fill="${o.water.col}"/><rect y="${y0}" width="${W}" height="${H - y0}" fill="url(#sky)" opacity=".35" transform="scale(1 -1) translate(0 ${-2 * y0 - (H - y0)})"/>`; const gx = (o.sun?.[0] ?? o.moon?.[0] ?? 0.5) * W; for (let k = 0; k < 40; k++) { const y = y0 + 6 + r() * (H - y0); const spread = (y - y0) * 0.5 + 30; svg += `<rect x="${gx - spread / 2 + (r() - 0.5) * spread}" y="${y}" width="${20 + r() * 90}" height="${2 + r() * 2}" rx="2" fill="${o.water.glint}" opacity="${0.25 + r() * 0.5}"/>`; } }
  if (o.flowers) for (let k = 0; k < o.flowers; k++) { const y = H * (0.8 + r() * 0.2), x = r() * W, s = 3 + (y / H - 0.78) * 30; svg += `<circle cx="${x}" cy="${y}" r="${s}" fill="${o.flowerCols[k % o.flowerCols.length]}" opacity=".9"/>`; }
  if (o.grass) for (let k = 0; k < 220; k++) { const x = r() * W, y = H * (0.9 + r() * 0.1), h = 14 + r() * 34; svg += `<path d="M${x} ${y} q${(r() - 0.5) * 14} ${-h / 2} ${(r() - 0.5) * 18} ${-h}" stroke="${o.grass}" stroke-width="2" fill="none" opacity=".8"/>`; }
  if (o.ger) svg += ger(o.ger[0] * W, o.ger[1] * H, o.ger[2], o.gerGlow);
  if (o.fire) { const [x, y] = o.fire; svg += `<circle cx="${x * W}" cy="${y * H}" r="220" fill="url(#warm)"/><path d="M${x * W - 16} ${y * H} Q${x * W - 20} ${y * H - 40} ${x * W} ${y * H - 70} Q${x * W + 22} ${y * H - 36} ${x * W + 16} ${y * H}Z" fill="#ffb347"/><path d="M${x * W - 8} ${y * H} Q${x * W - 8} ${y * H - 24} ${x * W} ${y * H - 42} Q${x * W + 10} ${y * H - 22} ${x * W + 8} ${y * H}Z" fill="#fff0b3"/>`; }
  if (o.deck) { const y = H * o.deck[1]; svg += `<rect y="${y}" width="${W}" height="${H - y}" fill="${o.deck[0]}"/><rect y="${y - 46}" width="${W}" height="5" fill="${o.deck[0]}"/>`; for (let x = 10; x < W; x += 64) svg += `<rect x="${x}" y="${y - 46}" width="5" height="46" fill="${o.deck[0]}"/>`; }
  if (o.couple) {
    const [cx, cy] = [o.couple[0] * W, o.couple[1] * H], cs = o.couple[2] * 1.3;
    const lx = (o.sun?.[0] ?? o.moon?.[0] ?? o.fire?.[0] ?? 0.5) * W, dir = lx >= cx + 15 * cs ? 1 : -1;
    const rim = o.rim || o.glowCol || (o.fire ? '#ffbe6b' : o.moon && !o.sun ? '#dfe6ff' : '#ffe3b8');
    svg += `<ellipse cx="${cx + 15 * cs}" cy="${cy - 60 * cs}" rx="${70 * cs}" ry="${95 * cs}" fill="${rim}" opacity=".16" filter="url(#b40)"/>`;
    svg += `<g filter="url(#b2)" opacity=".85">${couple(cx + dir * 1.6 * cs, cy - 0.8 * cs, cs, rim, o.pose)}</g>`;
    svg += couple(cx, cy, cs, o.coupleCol || '#1b1418', o.pose);
  }
  if (o.bokeh) for (let k = 0; k < o.bokeh; k++) { const big = r() < 0.4, rad = big ? 30 + r() * 60 : 8 + r() * 18; const c = ['#ffd88a', '#ffb86b', '#fff1cf', '#ff9e8a', o.glowCol || '#ffe6b0'][k % 5]; svg += `<circle cx="${r() * W}" cy="${H * (0.15 + r() * 0.8)}" r="${rad}" fill="${c}" opacity="${big ? 0.12 + r() * 0.12 : 0.25 + r() * 0.3}" filter="url(#b${big ? 6 : 2})"/>`; }
  if (o.lanterns) for (let k = 0; k < o.lanterns; k++) { const x = r() * W, y = H * (0.08 + r() * 0.55), s = 0.4 + r() * 1.1; svg += `<g transform="translate(${x} ${y}) scale(${s})"><circle r="46" fill="url(#warm)"/><rect x="-9" y="-13" width="18" height="24" rx="6" fill="#ffcf7a"/><rect x="-9" y="-13" width="18" height="24" rx="6" fill="#ff9e4a" opacity=".4"/></g>`; }
  if (o.strings) { for (let k = 0; k < 2; k++) { const y = H * (0.08 + k * 0.1); svg += `<path d="M-20 ${y} Q${W / 2} ${y + 120} ${W + 20} ${y}" stroke="#2a2326" stroke-width="2" fill="none"/>`; for (let t = 0.03; t < 1; t += 0.045) { const x = t * W, yy = y + 4 * 120 * t * (1 - t) + 6; svg += `<circle cx="${x}" cy="${yy}" r="22" fill="url(#warm)"/><circle cx="${x}" cy="${yy}" r="5" fill="#ffe2a0"/>`; } } }
  if (o.rain) for (let k = 0; k < o.rain; k++) { const x = r() * W, y = r() * H, l = 20 + r() * 40; svg += `<path d="M${x} ${y} l-6 ${l}" stroke="#dfe8f2" stroke-width="1.4" opacity="${0.15 + r() * 0.3}"/>`; }
  if (o.snow) for (let k = 0; k < o.snow; k++) { const d = r(); svg += `<circle cx="${r() * W}" cy="${r() * H}" r="${1 + d * 4}" fill="#fff" opacity="${0.4 + d * 0.5}"${d > 0.8 ? ' filter="url(#b2)"' : ''}/>`; }
  if (o.leak) svg += `<ellipse cx="${o.leak[0] * W}" cy="${o.leak[1] * H}" rx="${W * 0.35}" ry="${H * 0.5}" fill="${o.leak[2]}" opacity=".28" filter="url(#b40)"/>`;
  svg += `<rect width="${W}" height="${H}" fill="url(#vig)"/><rect width="${W}" height="${H}" filter="url(#grain)" opacity=".16"/></svg>`;
  return svg;
}

const SETS = {
  'saraa-temuulen': {
    'p01-steppe': { seed: 11, sky: ['#f6c08a', '#f9dcb2', '#fbe8cc'], sun: [0.7, 0.42, 0.035, '#fff6e2'], clouds: 6, cloudCol: '#fff1de', hills: ['#d9a77d', '#b87b58', '#7d4b39', '#4d2d24'], hillBase: [0.6, 0.68, 0.78, 0.9], mist: '#fbe2c4', smooth: 1, couple: [0.36, 0.905, 1.55], grass: '#3b221c', leak: [0.9, 0.2, '#ff9a5a'] },
    'p02-city': { seed: 12, bokeh: 18, sky: ['#2c3a6e', '#8e6a9a', '#f2a07b'], city: { y: 0.82, h: 260, col: '#221c33', roofs: 0 }, clouds: 4, cloudCol: '#f7b9a0', hills: ['#191428'], hillBase: [0.9], couple: [0.47, 0.95, 1.6], coupleCol: '#0e0b16', leak: [0.1, 0.9, '#ffb070'] },
    'p03-winter': { seed: 13, sky: ['#121a3d', '#2c3b6b', '#56689a'], stars: 160, moon: [0.78, 0.18, 0.022], hills: ['#5c6c95', '#8696bd', '#c9d4ea', '#eef2fa'], hillBase: [0.58, 0.66, 0.76, 0.86], mist: '#a9b8dc', smooth: 1, ger: [0.42, 0.86, 1.15], gerGlow: 1, snow: 220 },
    'p04-khuvsgul': { seed: 14, sky: ['#7fb0d6', '#bcd8ea', '#e8f1f2'], sun: [0.22, 0.2, 0.028, '#ffffff'], glowCol: '#ffffff', clouds: 7, hills: ['#6b8fa6', '#3f6676', '#2b4a46'], hillBase: [0.5, 0.56, 0.6], hillAmp: [0.12, 0.08, 0.05], water: { y: 0.62, col: '#3f7593', glint: '#e8f6ff' }, couple: [0.6, 0.96, 1.5], coupleCol: '#16242a' },
    'p05-gobi': { seed: 15, sky: ['#f08a5d', '#f6b07a', '#fad7a8'], sun: [0.3, 0.55, 0.05, '#fff0c9'], hills: ['#e39a62', '#c97845', '#a2552f', '#6e3520'], hillBase: [0.62, 0.7, 0.8, 0.92], hillAmp: [0.14, 0.12, 0.1, 0.06], smooth: 1, couple: [0.66, 0.84, 1.3], coupleCol: '#3a1a10', leak: [0.05, 0.1, '#ffcf7a'] },
    'p06-dusk': { seed: 16, bokeh: 12, sky: ['#3b2a5c', '#c0607a', '#f6b46b'], sun: [0.5, 0.74, 0.06, '#ffd29a'], glowCol: '#ffc28a', hills: ['#7a3d5a', '#4f2440', '#2a1424'], hillBase: [0.7, 0.8, 0.9], smooth: 1, lanterns: 26, couple: [0.47, 0.92, 1.9], coupleCol: '#170a12', pose: 'lean' },
    'p07-home': { seed: 17, bokeh: 8, sky: ['#0f1433', '#25285a', '#4b3f78'], stars: 220, moon: [0.2, 0.22, 0.02], hills: ['#2a2650', '#1b1a3c', '#0f0f26'], hillBase: [0.66, 0.76, 0.88], smooth: 1, ger: [0.66, 0.9, 1.0], gerGlow: 1, fire: [0.38, 0.92], couple: [0.42, 0.93, 1.25], coupleCol: '#08070f' },
    'p08-spring': { seed: 18, sky: ['#a9cfe6', '#dcecf0', '#f6f3e6'], sun: [0.8, 0.22, 0.03, '#fffdf2'], clouds: 8, hills: ['#a9c49d', '#7fa476', '#557d55', '#365c3c'], hillBase: [0.6, 0.68, 0.78, 0.9], mist: '#eef5ea', smooth: 1, flowers: 160, flowerCols: ['#f4d35e', '#ffffff', '#c7a6e8', '#f7a1b5'], couple: [0.3, 0.9, 1.4], coupleCol: '#203226' }
  },
  'anu-bold': {
    'p01-milky': { seed: 21, sky: ['#070a24', '#141a4a', '#2c2a66'], milky: 1, stars: 340, hills: ['#14143a', '#0b0b26', '#05051a'], hillBase: [0.74, 0.82, 0.92], smooth: 1, couple: [0.56, 0.925, 1.6], coupleCol: '#020210', vig: 0.55 },
    'p02-rooftop': { seed: 22, bokeh: 16, sky: ['#151b45', '#3a2f6b', '#a2678e'], stars: 90, moon: [0.72, 0.2, 0.026], city: { y: 0.86, h: 300, col: '#120f26', roofs: 1 }, couple: [0.3, 0.86, 1.4], coupleCol: '#08061a' },
    'p03-aurora': { seed: 23, sky: ['#061428', '#0f2b45', '#1c3d5a'], aurora: 1, stars: 200, hills: ['#16324a', '#0d2134', '#061220'], hillBase: [0.7, 0.8, 0.9], water: { y: 0.84, col: '#0b2236', glint: '#8ee6d0' }, couple: [0.5, 0.845, 1.2], coupleCol: '#030a12' },
    'p04-campfire': { seed: 24, bokeh: 8, sky: ['#0c0f2c', '#1e2050', '#3b2d5c'], stars: 260, hills: ['#26214a', '#17142f', '#0b0a1c'], hillBase: [0.68, 0.8, 0.9], smooth: 1, fire: [0.5, 0.92], couple: [0.36, 0.93, 1.5], coupleCol: '#06050e' },
    'p05-moonsea': { seed: 25, sky: ['#1a2350', '#3d4a85', '#7b86b8'], moon: [0.5, 0.3, 0.04], glowCol: '#e6e9ff', clouds: 5, cloudCol: '#c9cff0', water: { y: 0.66, col: '#202b5a', glint: '#e8ecff' }, hills: ['#1a2046'], hillBase: [0.66], hillAmp: [0.02], couple: [0.42, 0.98, 1.6], coupleCol: '#070a1e' },
    'p06-snow': { seed: 26, bokeh: 14, sky: ['#2a3466', '#5a6aa0', '#a8b6dc'], city: { y: 0.9, h: 220, col: '#1c2246', roofs: 1 }, snow: 300, couple: [0.6, 0.96, 1.7], coupleCol: '#0a0d22', strings: 1 },
    'p07-dawn': { seed: 27, sky: ['#28306a', '#c3809b', '#f7c9a0'], sun: [0.62, 0.78, 0.04, '#ffe9c9'], stars: 40, hills: ['#7d6b98', '#4e4473', '#2b2648'], hillBase: [0.68, 0.78, 0.9], mist: '#e9b8b4', smooth: 1, couple: [0.4, 0.91, 1.5], coupleCol: '#140f28', pose: 'lean' }
  },
  'emma-leo': {
    'p01-rain': { seed: 31, bokeh: 20, sky: ['#5d6b7a', '#8b96a3', '#c2c6cc'], city: { y: 0.84, h: 340, col: '#3a414b', roofs: 1 }, rain: 520, couple: [0.48, 0.96, 1.9], coupleCol: '#16181d', pose: 'umbrella', strings: 1, vig: 0.5 },
    'p02-cafe': { seed: 32, bokeh: 26, sky: ['#2f2a3c', '#6b4f5a', '#d19a83'], strings: 1, city: { y: 0.94, h: 420, col: '#2a2129', roofs: 1 }, couple: [0.36, 0.97, 1.6], coupleCol: '#120c10', leak: [0.95, 0.7, '#ff9a6a'] },
    'p03-bridge': { seed: 33, sky: ['#3d4f7c', '#9d8fb4', '#f0c3b8'], sun: [0.75, 0.6, 0.03, '#fff1e6'], water: { y: 0.7, col: '#46557f', glint: '#ffe8de' }, city: { y: 0.7, h: 120, col: '#2f3654', roofs: 1 }, couple: [0.3, 0.955, 1.4], coupleCol: '#141828', deck: ['#1a1f33', 0.955] },
    'p04-sea': { seed: 34, sky: ['#f4d3d0', '#f7e3dc', '#fbf2ea'], sun: [0.5, 0.5, 0.05, '#ffffff'], glowCol: '#fff4f0', water: { y: 0.6, col: '#c9a9b7', glint: '#ffffff' }, couple: [0.44, 0.97, 1.7], coupleCol: '#4a3440', vig: 0.25 },
    'p05-field': { seed: 35, sky: ['#f6c4c2', '#fbe0d6', '#fdf1e6'], sun: [0.2, 0.3, 0.03, '#fffaf2'], hills: ['#e6b3b6', '#c98e98', '#9e6b7a'], hillBase: [0.66, 0.76, 0.88], mist: '#fde7e1', smooth: 1, flowers: 240, flowerCols: ['#ffffff', '#f7a1b5', '#e86a92', '#fff0c2'], couple: [0.58, 0.88, 1.4], coupleCol: '#4d2a36', vig: 0.25 },
    'p06-window': { seed: 36, bokeh: 24, sky: ['#47515f', '#6d7684', '#9aa1ab'], city: { y: 0.76, h: 260, col: '#3a414b', roofs: 1 }, rain: 260, leak: [0.2, 0.3, '#ffc89a'], strings: 0, couple: [0.66, 1.0, 2.4], coupleCol: '#1c1f25', pose: 'lean' }
  }
};

for (const [slug, scenes] of Object.entries(SETS)) {
  const dir = path.join(OUT, slug); fs.mkdirSync(dir, { recursive: true });
  for (const [name, o] of Object.entries(scenes)) {
    await sharp(Buffer.from(scene(o))).webp({ quality: 82 }).toFile(path.join(dir, name + '.webp'));
  }
  console.log(slug, Object.keys(scenes).length, 'images');
}
