// New couple: npm run story:new <slug> [-- --en]
// Creates stories/<slug>/story.ts from the template, public/stories/<slug>/, and registers it in stories/index.ts.
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

const root = process.cwd();
let slug = process.argv[2];
const en = process.argv.includes('--en');
if (!slug || !/^[a-z0-9-]+$/.test(slug)) { console.error('Usage: npm run story:new <slug>   (lowercase letters, digits, dashes; e.g. saraa-temuulen)'); process.exit(1); }
// A short random tail keeps the link hard to guess: /s/saraa-temuulen-7k2f
if (!process.argv.includes('--exact')) slug += '-' + crypto.randomBytes(3).toString('hex').slice(0, 4);

const dir = path.join(root, 'stories', slug);
if (fs.existsSync(dir)) { console.error(`stories/${slug} already exists`); process.exit(1); }
const camel = slug.replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase()).replace(/^[0-9]/, d => '_' + d);

let tpl = fs.readFileSync(path.join(root, 'stories', '_template', 'story.ts'), 'utf8').replaceAll('__SLUG__', slug).replace("lang: 'mn'", en ? "lang: 'en'" : "lang: 'mn'");
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(path.join(dir, 'story.ts'), tpl);
fs.mkdirSync(path.join(root, 'public', 'stories', slug), { recursive: true });

const idx = path.join(root, 'stories', 'index.ts');
let s = fs.readFileSync(idx, 'utf8');
s = s.replace('// story:new adds new couples above this line', `import ${camel} from './${slug}/story';\n// story:new adds new couples above this line`);
s = s.replace(/export const STORIES: Story\[\] = \[([^\]]*)\]/, (_, list) => `export const STORIES: Story[] = [${list.trim()}, ${camel}]`);
fs.writeFileSync(idx, s);

console.log(`\nCreated stories/${slug}/story.ts and public/stories/${slug}/`);
console.log(`Next:\n  1. npm run story:photos ${slug} "C:\\path\\to\\their\\photos"\n  2. Edit stories/${slug}/story.ts\n  3. npm run dev  →  http://localhost:3000/s/${slug}\n`);
