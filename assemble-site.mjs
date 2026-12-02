import fs from 'fs';
import { samples } from './src/samples.mjs';
const R = f => fs.readFileSync(f, 'utf8');
const photos = {}; for (let i = 1; i <= 12; i++) { const n = 'p' + String(i).padStart(2, '0'); photos[n] = 'data:image/jpeg;base64,' + fs.readFileSync(`media/prev/${n}.jpg`).toString('base64'); }
const voice = 'data:audio/wav;base64,' + fs.readFileSync('media/sample-voice.wav').toString('base64');
const J = o => JSON.stringify(o).replace(/</g, '\\u003c');
let html = R('site/storefront.src.html')
  .replace('/*__CORE__*/', () => R('src/core.js'))
  .replace('/*__TPLS__*/', () => ['note', 'letter', 'keepsake', 'heirloom'].map(t => R(`src/${t}.js`)).join('\n'))
  .replace('/*__PHOTOS__*/{}', () => J(photos)).replace('/*__VOICE__*/', () => voice).replace('/*__SAMPLES__*/{}', () => J(samples));
fs.writeFileSync('site/index.html', html); console.log('storefront', (html.length / 1024).toFixed(0), 'KB');
