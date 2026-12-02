// Dev script: builds the four example pages (English + Mongolian in one page) and the kit's sample order.
import fs from 'fs';
import { samples } from './src/samples.mjs';
import { buildOrder, render } from './kit/build.mjs';
const MEDIA = new URL('./media/', import.meta.url).pathname;
const toOrder = (tplName, lang, s) => {
  const o = structuredClone(s); o.template = tplName; o.lang = lang;
  o.photos = (o.photos || []).map(p => ({ ...p, file: `photos/${p.file}.jpg` }));
  if (tplName === 'keepsake' || tplName === 'heirloom') { o.voice = 'sample-voice.wav'; o.voiceLabel += lang === 'mn' ? ' (жишээ ая)' : ' (sample tone)'; }
  if (tplName === 'keepsake') o.openOn = '2027-02-14';
  if (tplName === 'heirloom') o.pin = '1234';
  return o;
};
fs.mkdirSync('demos', { recursive: true });
for (const t of ['note', 'letter', 'keepsake', 'heirloom']) {
  const variants = {};
  for (const lang of ['en', 'mn']) variants[lang] = await buildOrder(toOrder(t, lang, samples[lang][t]), MEDIA, { demo: true });
  const title = { note: 'Note example', letter: 'Letter example', keepsake: 'Keepsake example', heirloom: 'Heirloom example' }[t];
  const html = render(t, { variants, defaultLang: 'mn' }, 'mn', `Hairt ${title}`);
  fs.writeFileSync(`demos/${t}.html`, html);
  console.log(t, (html.length / 1024).toFixed(0) + ' KB');
}
// Sample order for the kit (Keepsake, Mongolian, PIN + countdown) with its media.
const so = toOrder('keepsake', 'mn', samples.mn.keepsake);
so.pin = '482913'; so.openOn = '2027-02-14'; so.voiceLabel = samples.mn.keepsake.voiceLabel;
fs.mkdirSync('kit/sample-order/photos', { recursive: true });
for (const p of so.photos) fs.copyFileSync(MEDIA + p.file, 'kit/sample-order/' + p.file);
fs.copyFileSync(MEDIA + 'sample-voice.wav', 'kit/sample-order/voice.wav'); so.voice = 'voice.wav';
fs.writeFileSync('kit/sample-order/order.json', JSON.stringify(so, null, 2));
