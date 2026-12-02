#!/usr/bin/env node
// Hairt order builder: fills a template with one order and writes a finished, self-contained page.
//   npm install sharp        (once, for photo compression)
//   node build.mjs sample-order/order.json
// See README.md for the order.json fields.
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
import { webcrypto as crypto } from 'crypto';
const require = createRequire(import.meta.url);
const sharp = require('sharp');
const HERE = path.dirname(new URL(import.meta.url).pathname);

export const RULES = {
  note:     { price: 9900,  chars: 500,   photos: 0,  voice: false, pin: false, countdown: false },
  letter:   { price: 24900, chars: 1500,  photos: 3,  voice: false, pin: false, countdown: false },
  keepsake: { price: 49900, chars: 4000,  photos: 10, voice: true,  pin: true,  countdown: true },
  heirloom: { price: 99000, chars: 12000, photos: 20, voice: true,  pin: true,  countdown: true, letters: 5 }
};
const AUDIO = { '.m4a': 'audio/mp4', '.mp4': 'audio/mp4', '.aac': 'audio/aac', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.oga': 'audio/ogg', '.webm': 'audio/webm', '.wav': 'audio/wav' };

/* All the writing in an order, for the character limit. */
export const textOf = o => [o.message, o.closing, o.letter, ...(o.chapters || []).map(c => c.title + c.text), ...(o.openWhen || []).map(l => l.title + l.text), ...(o.stars || []).map(s => s.caption || '')].filter(Boolean).join('');

export function check(o) {
  const r = RULES[o.template], err = [];
  if (!r) throw new Error(`template must be one of: ${Object.keys(RULES).join(', ')}`);
  if (!o.to || !o.from) err.push('"to" and "from" are required');
  const n = [...textOf(o)].length; if (n > r.chars) err.push(`text is ${n} characters; ${o.template} allows ${r.chars}`);
  const p = (o.photos || []).length; if (p > r.photos) err.push(`${p} photos; ${o.template} allows ${r.photos}`);
  if (o.voice && !r.voice) err.push(`voice notes start at Keepsake`);
  if (o.pin && !r.pin) err.push(`PIN lock starts at Keepsake`);
  if (o.pin && !/^\d{4,8}$/.test(String(o.pin))) err.push('PIN must be 4 to 8 digits (6 recommended)');
  if (o.openOn && !r.countdown) err.push(`countdown starts at Keepsake (remove "openOn")`);
  if (o.openOn && !/^\d{4}-\d{2}-\d{2}$/.test(o.openOn)) err.push('openOn must be YYYY-MM-DD');
  if ((o.openWhen || []).length > (r.letters || 0)) err.push(`up to ${r.letters || 0} "Open when" letters`);
  if ((o.stars || []).length > r.photos) err.push(`up to ${r.photos} stars`);
  if (err.length) throw new Error('Order not valid:\n - ' + err.join('\n - '));
}

/* Photos: honour EXIF rotation, fit inside maxPx, JPEG at quality, metadata stripped. */
async function photo(file, maxPx = 1600, quality = 80) {
  return sharp(file).rotate().resize({ width: maxPx, height: maxPx, fit: 'inside', withoutEnlargement: true }).jpeg({ quality, mozjpeg: true }).toBuffer();
}
const b64 = u => Buffer.from(u).toString('base64');

/* Encrypt: PBKDF2-SHA256 (200,000 iterations) -> AES-GCM-256. Binary photos/audio ride inside the ciphertext. */
export async function seal(content, blobs, pin, iter = 200000) {
  let off = 0; const meta = blobs.map(b => { const m = { o: off, l: b.buf.length, t: b.type }; off += b.buf.length; return m; });
  const json = Buffer.from(JSON.stringify({ content, blobs: meta }));
  const head = Buffer.alloc(4); head.writeUInt32BE(json.length);
  const pt = Buffer.concat([head, json, ...blobs.map(b => b.buf)]);
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const km = await crypto.subtle.importKey('raw', new TextEncoder().encode(String(pin)), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: iter, hash: 'SHA-256' }, km, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, pt);
  return { salt: b64(salt), iv: b64(iv), iter, ct: b64(new Uint8Array(ct)) };
}

/* Build the order object the page reads. dir = folder that photo/voice paths are relative to. */
export async function buildOrder(o, dir, opts = {}) {
  check(o);
  const blobs = [], sealed = !!o.pin;
  const ref = (buf, type) => { if (sealed) { blobs.push({ buf, type }); return 'blob:' + (blobs.length - 1); } return `data:${type};base64,${b64(buf)}`; };
  const c = { ...o }; delete c.pin; delete c.openOn; delete c.template; delete c.lang;
  c.photos = [];
  for (const p of o.photos || []) c.photos.push({ caption: p.caption || '', src: ref(await photo(path.resolve(dir, p.file), opts.maxPx, opts.quality), 'image/jpeg') });
  if (o.voice) {
    const f = path.resolve(dir, o.voice), t = AUDIO[path.extname(f).toLowerCase()];
    if (!t) throw new Error(`voice note type not supported: ${path.extname(f)} (use m4a, mp3, ogg, webm or wav)`);
    const buf = fs.readFileSync(f); if (buf.length > 4e6) console.warn(`! voice note is ${(buf.length / 1e6).toFixed(1)} MB; under 2 MB keeps the page quick`);
    c.voice = ref(buf, t);
  }
  const out = { v: 1, template: o.template, lang: o.lang === 'en' ? 'en' : 'mn', to: o.to };
  if (o.openOn) out.openOn = o.openOn;
  if (opts.demo) { out.demo = true; if (o.pin) out.demoPin = String(o.pin); }
  if (sealed) out.sealed = await seal(c, blobs, o.pin); else out.content = c;
  return out;
}

export function render(template, orderObj, lang, title) {
  const html = fs.readFileSync(path.join(HERE, 'templates', template + '.html'), 'utf8');
  const json = JSON.stringify(orderObj).replace(/</g, '\\u003c');
  const escT = String(title).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  return html.replace('{{LANG}}', lang === 'en' ? 'en' : 'mn').replace('{{PAGE_TITLE}}', () => escT).replace('{{ORDER_JSON}}', () => json);
}

const slug = s => String(s).normalize('NFKD').toLowerCase().replace(/[^a-z0-9Ѐ-ӿ]+/g, '-').replace(/^-|-$/g, '') || 'order';

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) {
  const file = process.argv[2];
  if (!file) { console.log('Usage: node build.mjs path/to/order.json'); process.exit(1); }
  const o = JSON.parse(fs.readFileSync(file, 'utf8'));
  try {
    const order = await buildOrder(o, path.dirname(path.resolve(file)));
    const html = render(o.template, order, o.lang, o.title || o.to);
    fs.mkdirSync(path.join(HERE, 'out'), { recursive: true });
    const outFile = path.join(HERE, 'out', `${o.template}-${slug(o.to)}-${new Date().toISOString().slice(0, 10)}.html`);
    fs.writeFileSync(outFile, html);
    console.log(`Wrote ${path.relative(process.cwd(), outFile)} (${(html.length / 1024).toFixed(0)} KB, ${[...textOf(o)].length}/${RULES[o.template].chars} characters)`);
    if (o.pin) console.log(`PIN-locked. Print the PIN on the card: ${o.pin}. It is not stored anywhere in the page.`);
    if (html.length > 15e6) console.warn('! Page is over 15 MB; artifacts allow 16 MB. Use fewer or smaller photos.');
  } catch (e) { console.error(e.message); process.exit(1); }
}
