// Build guard: a real couple's story (anything in stories/ that isn't an example) must never be deployed
// from a public GitHub repo, because the repo itself would publish their words and photos.
// Runs before every build. Fails the build if it finds real stories and the repo is publicly readable.
import fs from 'fs';
import path from 'path';

const root = process.cwd();
const idx = fs.readFileSync(path.join(root, 'stories', 'index.ts'), 'utf8');
const examples = new Set((idx.match(/EXAMPLES\s*=\s*\[([^\]]*)\]/)?.[1] ?? '').match(/'([^']+)'/g)?.map(s => s.slice(1, -1)) ?? []);
const real = fs.readdirSync(path.join(root, 'stories'), { withFileTypes: true })
  .filter(d => d.isDirectory() && !d.name.startsWith('_') && !examples.has(d.name)).map(d => d.name);

if (!real.length) { console.log('[story-privacy] only example stories; ok'); process.exit(0); }

const owner = process.env.VERCEL_GIT_REPO_OWNER, repo = process.env.VERCEL_GIT_REPO_SLUG;
if (!owner || !repo) { console.log(`[story-privacy] ${real.length} real stor${real.length === 1 ? 'y' : 'ies'}; not a Vercel Git build, skipping the repo check`); process.exit(0); }
try {
  // Unauthenticated: a private repo answers 404, a public one 200.
  const r = await fetch(`https://api.github.com/repos/${owner}/${repo}`, { headers: { accept: 'application/vnd.github+json', 'user-agent': 'hairt-build' } });
  if (r.ok && (await r.json()).private === false) {
    console.error(`\n[story-privacy] STOP: ${real.length} real couple stor${real.length === 1 ? 'y is' : 'ies are'} in a PUBLIC GitHub repo (${owner}/${repo}).`);
    console.error('Make the repository private on GitHub (Settings → General → Danger Zone → Change visibility), then redeploy.\n');
    process.exit(1);
  }
  console.log('[story-privacy] repo is private; ok');
} catch (e) {
  console.warn('[story-privacy] could not check repo visibility:', e instanceof Error ? e.message : e);
}
