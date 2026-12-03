// Build-time asset pipeline (runs before `next build`).
// Downloads pinned CC0 / public-domain botanical plates and CC0 table textures, removes the paper
// background, and writes transparent WebP files into public/assets plus lib/assets-manifest.json.
// If a source can't be reached, a drawn fallback is written instead so the build never breaks.
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { cutout } from './cutout.mjs';

const ROOT = path.dirname(path.dirname(new URL(import.meta.url).pathname));
const OUT = path.join(ROOT, 'public/assets');

/** Every asset, with where it came from and its license (also rendered at /credits and in CREDITS.md). */
const CREDITS = JSON.parse(await fs.readFile(path.join(ROOT, 'lib/credits.json'), 'utf8'));
export const FLOWERS = CREDITS.flowers;
const PH = 'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k';
export const TABLES = CREDITS.tables;
const ALL_FLOWERS = ['rose', 'lily', 'peony', 'tulip', 'lavender'];

async function get(url) {
  const r = await fetch(url, { headers: { 'user-agent': 'hairt-asset-build/1.0 (+https://hairt.vercel.app)' }, redirect: 'follow', signal: AbortSignal.timeout(30000) });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return Buffer.from(await r.arrayBuffer());
}

/** Drawn fallback (used for tulip, and for any plate that can't be fetched). */
function fallbackFlowerSvg(kind) {
  const c = { rose: ['#B4243B', '#D94B62'], lily: ['#E8742C', '#F4A25C'], peony: ['#E68AA2', '#F6C3D0'], tulip: ['#D8402F', '#F07A62'], lavender: ['#8C6BC0', '#B9A1E0'] }[kind] || ['#B4243B', '#D94B62'];
  const head = kind === 'lavender'
    ? Array.from({ length: 10 }, (_, i) => `<ellipse cx="${i % 2 ? 108 : 92}" cy="${60 + i * 12}" rx="9" ry="12" fill="${i % 2 ? c[1] : c[0]}"/>`).join('')
    : kind === 'tulip'
      ? `<path d="M70 120 C60 70 80 40 100 34 C120 40 140 70 130 120 C115 130 85 130 70 120z" fill="${c[1]}"/><path d="M70 120 C64 84 74 60 86 52 C90 80 88 104 70 120z" fill="${c[0]}"/><path d="M130 120 C136 84 126 60 114 52 C110 80 112 104 130 120z" fill="${c[0]}"/>`
      : `<circle cx="100" cy="84" r="52" fill="${c[0]}"/><circle cx="100" cy="84" r="34" fill="${c[1]}"/><circle cx="100" cy="84" r="16" fill="${c[0]}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="420"><path d="M100 130 C96 220 104 300 100 410" stroke="#56744A" stroke-width="6" fill="none"/><path d="M100 250 q-40 -30 -70 -10 q30 30 70 10z" fill="#5F7F4E"/><path d="M100 300 q40 -30 70 -6 q-30 28 -70 6z" fill="#7C9A63"/>${head}</svg>`;
}
function fallbackTableSvg(id) {
  const [a, b] = id === 'walnut' ? ['#3B2418', '#5A3726'] : ['#D9C4A3', '#E8D8BC'];
  const lines = Array.from({ length: 60 }, (_, i) => `<path d="M0 ${i * 17 + (i % 3) * 3} C 300 ${i * 17 - 6}, 700 ${i * 17 + 8}, 1024 ${i * 17}" stroke="${i % 2 ? a : b}" stroke-opacity=".35" stroke-width="${1 + (i % 4)}" fill="none"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024"><rect width="1024" height="1024" fill="${b}"/>${lines}</svg>`;
}

const manifest = { flowers: Object.fromEntries(ALL_FLOWERS.map(f => [f, []])), tables: {}, built: new Date().toISOString(), fallbacks: [] };
await fs.mkdir(path.join(OUT, 'flowers'), { recursive: true });

await Promise.all(FLOWERS.map(async f => {
  const file = `flowers/${f.id}.webp`;
  try {
    await fs.writeFile(path.join(OUT, file), await cutout(await get(f.url)));
  } catch (e) {
    console.warn(`[assets] ${f.id}: ${e.message}; using drawn fallback`);
    manifest.fallbacks.push(f.id);
    await sharp(Buffer.from(fallbackFlowerSvg(f.flower))).webp().toFile(path.join(OUT, file));
  }
  manifest.flowers[f.flower].push('/assets/' + file);
}));
for (const k of ALL_FLOWERS) if (!manifest.flowers[k].length) {
  const file = `flowers/${k}-drawn.webp`;
  await sharp(Buffer.from(fallbackFlowerSvg(k))).webp().toFile(path.join(OUT, file));
  manifest.flowers[k].push('/assets/' + file);
}
for (const k of ALL_FLOWERS) manifest.flowers[k].sort();

await Promise.all(TABLES.map(async t => {
  const file = `table-${t.id}.webp`;
  let buf = null;
  for (const name of [`${t.slug}_diff_1k.jpg`, `${t.slug}_col_1_1k.jpg`, `${t.slug}_col_1k.jpg`]) {
    try { buf = await get(`${PH}/${t.slug}/${name}`); break; } catch { /* try next */ }
  }
  if (!buf) { console.warn(`[assets] table ${t.id}: using drawn fallback`); manifest.fallbacks.push('table-' + t.id); buf = await sharp(Buffer.from(fallbackTableSvg(t.id))).png().toBuffer(); }
  await sharp(buf).resize(1024, 1024, { fit: 'cover' }).webp({ quality: 78 }).toFile(path.join(OUT, file));
  manifest.tables[t.id] = '/assets/' + file;
}));

await fs.writeFile(path.join(ROOT, 'lib/assets-manifest.json'), JSON.stringify(manifest, null, 2));
console.log(`[assets] flowers: ${FLOWERS.length - manifest.fallbacks.filter(x => !x.startsWith('table')).length}/${FLOWERS.length} from sources, tables: ${TABLES.length - manifest.fallbacks.filter(x => x.startsWith('table')).length}/${TABLES.length}, fallbacks: ${manifest.fallbacks.join(', ') || 'none'}`);
