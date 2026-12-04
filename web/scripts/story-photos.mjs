// Prepare a couple's media: npm run story:photos <slug> <folder>
// Photos → rotated upright, max 2000 px, WebP q82, metadata (GPS, camera) stripped, named 01.webp, 02.webp… in file-name order.
// Audio (mp3 m4a ogg wav) and video (mp4 webm mov) are copied as they are. Keep videos short and under ~15 MB.
import fs from 'fs';
import path from 'path';
import sharp from 'sharp';

const [slug, src] = process.argv.slice(2);
if (!slug || !src) { console.error('Usage: npm run story:photos <slug> <folder with their photos>'); process.exit(1); }
const out = path.join(process.cwd(), 'public', 'stories', slug);
if (!fs.existsSync(path.join(process.cwd(), 'stories', slug))) { console.error(`No stories/${slug}. Run npm run story:new first.`); process.exit(1); }
fs.mkdirSync(out, { recursive: true });

const files = fs.readdirSync(src).filter(f => !f.startsWith('.')).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
const IMG = /\.(jpe?g|png|webp|avif|tiff?|heic|heif)$/i, AUD = /\.(mp3|m4a|ogg|wav|aac)$/i, VID = /\.(mp4|webm|mov)$/i;
let n = 0; const lines = [];
for (const f of files) {
  const from = path.join(src, f);
  if (IMG.test(f)) {
    const name = String(++n).padStart(2, '0') + '.webp';
    try {
      const info = await sharp(from).rotate().resize({ width: 2000, height: 2000, fit: 'inside', withoutEnlargement: true }).webp({ quality: 82 }).toFile(path.join(out, name));
      lines.push(`  { src: p('${name}'), caption: '' },   // ${f}  ${info.width}×${info.height}`);
    } catch (e) { n--; console.warn(`! ${f}: ${e.message} (HEIC from iPhone? export it as JPEG first)`); }
  } else if (AUD.test(f) || VID.test(f)) {
    const name = f.toLowerCase().replace(/[^a-z0-9.]+/g, '-');
    fs.copyFileSync(from, path.join(out, name));
    lines.push(`  // ${AUD.test(f) ? 'music' : 'video'}: p('${name}')`);
  }
}
const size = fs.readdirSync(out).reduce((t, f) => t + fs.statSync(path.join(out, f)).size, 0);
console.log(`\n${n} photos → public/stories/${slug}/  (${(size / 1e6).toFixed(1)} MB in the folder)\n\nPaste into story.ts and add captions:\n`);
console.log(lines.join('\n') + '\n');
