// Build-time: download the built-in background tracks (Kevin MacLeod, incompetech.com, CC BY 4.0) into public/music.
// Not stored in git. Downloads are cached in .next/cache so later builds don't fetch them again.
// A track that can't be fetched is skipped with a warning (the letter then plays without it); the build never fails here.
import fs from 'node:fs/promises';
import path from 'node:path';

const ROOT = path.dirname(path.dirname(new URL(import.meta.url).pathname));
const OUT = path.join(ROOT, 'public/music');
const CACHE = path.join(ROOT, '.next/cache/hairt-music');
const TRACKS = JSON.parse(await fs.readFile(path.join(ROOT, 'lib/music.json'), 'utf8'));
await fs.mkdir(OUT, { recursive: true });
await fs.mkdir(CACHE, { recursive: true });

const exists = f => fs.stat(f).then(s => s.size > 100_000, () => false);
let ok = 0;
await Promise.all(TRACKS.map(async t => {
  const out = path.join(OUT, `${t.id}.mp3`), cached = path.join(CACHE, `${t.id}.mp3`);
  try {
    if (!(await exists(cached))) {
      const url = `https://incompetech.com/music/royalty-free/mp3-royaltyfree/${encodeURIComponent(t.title)}.mp3`;
      const r = await fetch(url, { headers: { 'user-agent': 'hairt-build/1.0 (+https://hairt.vercel.app/credits)' }, signal: AbortSignal.timeout(60000) });
      if (!r.ok) throw new Error(`${r.status}`);
      const buf = Buffer.from(await r.arrayBuffer());
      if (buf.length < 100_000 || buf.subarray(0, 3).toString() === '<!D') throw new Error('not an mp3');
      await fs.writeFile(cached, buf);
    }
    await fs.copyFile(cached, out);
    ok++;
  } catch (e) { console.warn(`[music] skipped ${t.title}: ${e.message}`); }
}));
console.log(`[music] ${ok}/${TRACKS.length} tracks ready`);
