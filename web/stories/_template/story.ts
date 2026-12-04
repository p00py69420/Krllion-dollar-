import type { Story } from '../types';

// Their photos, music and video go in public/stories/__SLUG__/ (run: npm run story:photos __SLUG__ <folder>)
const p = (f: string) => `/stories/__SLUG__/${f}`;

const story: Story = {
  slug: '__SLUG__',
  lang: 'mn',
  title: 'Чамд',                       // browser tab title: short and private
  couple: ['Нэр 1', 'Нэр 2'],          // recipient first reads the first name on the seal
  theme: {
    // The page's light from top to bottom. 3–4 stops: e.g. morning → dusk → night.
    sky: [
      { top: '#F8E2BF', bottom: '#F2C395', ink: '#3A2218' },
      { top: '#8E4766', bottom: '#D9785F', ink: '#FFF1E2' },
      { top: '#14173A', bottom: '#2A2350', ink: '#F4E6D2' }
    ],
    accent: '#9C2F2B',                 // wax seal, dates
    glow: '#FFC983',                   // light around the 3D keepsake
    paper: '#FBF3E6',
    paperInk: '#3B2A20',
    // Mongolian text: alegreya, cormorant, ebgaramond, lora, manrope, prata, caveat. English only: fraunces, marck, playfair
    fonts: { display: 'alegreya', body: 'lora', hand: 'caveat' },
    particles: 'embers',               // embers | petals | snow | fireflies | lanterns | none
    grain: 0.5,
    leaks: true
  },
  artifact: { kind: 'ring', metal: '#E9C27B', gem: '#FFFFFF' },  // or { kind: 'heart', color } / { kind: 'rose', color } / { kind: 'none' }
  music: { generative: 'steppe' },     // or { src: p('song.mp3'), title: 'Дууны нэр' }
  intro: { line: 'Зөвхөн чамд зориулав', button: 'Нээх' },
  sections: [
    { type: 'hero', kicker: '2021 оноос хойш', subtitle: 'Нэг мөрөөр та хоёрын түүх' },
    {
      type: 'chapter', artifact: 'left', title: 'Анх танилцсан өдөр', date: '2021.05.14', place: 'Газрын нэр',
      text: 'Эхний догол мөр.\n\nХоёр дахь догол мөр (хоосон мөрөөр тусгаарлана).',
      photos: [{ src: p('01.webp'), caption: 'Зургийн тайлбар' }]
    },
    { type: 'quote', artifact: 'small', text: 'Нэг богино, хүчтэй өгүүлбэр.', by: 'Нэр 2' },
    {
      type: 'film', artifact: 'hidden', title: 'Бидний зун',
      frames: [{ photo: { src: p('02.webp') }, line: 'Хадмал үг 1' }, { photo: { src: p('03.webp') }, line: 'Хадмал үг 2' }]
      // video: p('clip.mp4')   ← a real clip instead of photos (muted, loops)
    },
    { type: 'polaroids', artifact: 'hidden', title: 'Хадгалсан агшнууд', photos: [{ src: p('04.webp'), caption: '…' }] },
    { type: 'counter', artifact: 'small', since: '2021-05-14', before: 'Бид хамт байсаар', after: '…' },
    // { type: 'sky', title: 'Бидний од эрхэс', stars: [{ label: 'Анхны уулзалт', date: '2020.10.03', text: '…' }] },
    { type: 'letter', artifact: 'hidden', to: 'Нэр 1 минь,', from: 'Нэр 2', date: '2025', text: 'Захидлын үг.\n\nШинэ догол мөр.' },
    { type: 'finale', artifact: 'center', title: 'Хайртай шүү', text: 'Төгсгөлийн үг.', signature: 'Нэр 2' }
  ]
};

export default story;
