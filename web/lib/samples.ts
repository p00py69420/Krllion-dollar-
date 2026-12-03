import type { DraftContent, Features, Lang, LetterView, Template } from './types';
import { emptyContent } from './content';

/** Drawn sample "photos" for demos (no stock images, no remote files). */
function scene(i: number) {
  const skies = [['#F7C59F', '#FBE7D3'], ['#8FB8DE', '#E3EEF7'], ['#1D1B4A', '#4A3F7A'], ['#F3B6B9', '#FDE8E4'], ['#CFE3EA', '#F4F7F2'], ['#FFD9A8', '#FFEFD9']];
  const hills = [['#C99B80', '#6F4B3E'], ['#9FB59A', '#46614A'], ['#2E2A5A', '#15132E'], ['#E6A8AD', '#B97A80'], ['#C9D6DC', '#9FB1BB'], ['#D8A86C', '#7B5232']];
  const [a, b] = skies[i % 6], [c, d] = hills[i % 6];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="400" height="300" fill="url(#g)"/><circle cx="${300 - i * 30}" cy="${70 + i * 6}" r="26" fill="#FFF6E6" opacity=".9"/><path d="M0 210 Q100 ${160 + i * 4} 200 200 T400 ${190 - i * 3} V300 H0z" fill="${c}"/><path d="M0 250 Q120 ${215 + i * 3} 240 245 T400 240 V300 H0z" fill="${d}"/>${i % 2 ? '<g transform="translate(120 228)"><rect x="-26" y="-24" width="52" height="26" rx="4" fill="#F6F2EA"/><path d="M-30 -22 Q0 -52 30 -22z" fill="#EFE8DC"/><rect x="-6" y="-16" width="12" height="18" fill="#C0503C"/></g>' : ''}</svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

const copy = {
  mn: {
    to: 'Сараа', from: 'Тэмүүлэн',
    body: 'Өглөөний мэнд, хайрт минь. Үргэлж хамт.\n\nУлаан термосонд сүүтэй цай байгаа, сүүлийн хоёр бууз чинийх. Би тоолчихсон. Ороолтоо аваарай, өнөөдөр салхи ширүүн байна.\n\nЧамтай өнгөрүүлсэн өдөр бүрд баярлалаа.',
    moments: [
      ['Анх танилцсан өдөр', 'Чи дараалалд зогсож байгаарай гээд хоёр зайрмагтай буцаж ирсэн. Тэр чинь төлөвлөгөө байсан уу, одоо хүртэл мэдэхгүй.', 'Улсын их дэлгүүр', 47.9172, 106.9119],
      ['Анхны өвөл', 'Хасах гучин хэм, эмээгийн чинь гэр, шөнө унтарсан зуух. Чи галаа түлж, би унтаж байгаа дүр эсгэсэн.', 'Тэрэлж', 47.9895, 107.4625],
      ['Хөвсгөлийн зун', 'Чи хүйтэн усанд орно гээд зөрүүдэлсэн. Би эрэг дээр хөнжилтэй хүлээсэн.', 'Хатгал', 50.4417, 100.1556],
      ['Бидний байр', 'Хоосон өрөөнд шалан дээр суугаад анхны оройн хоолоо идсэн.', null, null, null],
      ['Чиний төрсөн өдөр', 'Бялуу чинь хажуу тийшээ хазайсан ч хамгийн амттай нь байсан.', null, null, null],
      ['Өнгөрсөн ням гараг', 'Ямар ч төлөвлөгөөгүй, зүгээр л хамт байсан өдөр.', null, null, null]
    ],
    ow: [['Намайг санахдаа нээгээрэй', 'Дээшээ хар. Хаана ч байсан бид нэг тэнгэр дор байна.'], ['Нойр хүрэхгүй үедээ нээгээрэй', 'Зуунаас доош тоол. Жаран орчимд би үргэлж чамайг бодож эхэлдэг.'], ['Муудалцсан үедээ нээгээрэй', 'Уучлаарай. Намайг ирж олоорой, би цай буцалгаад хүлээж байя.']]
  },
  en: {
    to: 'Saraa', from: 'Temuulen',
    body: "Morning, my love. Always together.\n\nThere's milk tea in the red thermos and the last two buuz are yours. I counted. Take your scarf, the wind is sharp today.\n\nThank you for every day with you.",
    moments: [
      ['The day we met', "You asked me to hold your place in the queue and came back with two ice creams. I still don't know if that was a plan.", 'State Department Store', 47.9172, 106.9119],
      ['Our first winter', 'Minus thirty, your grandmother’s ger, and a stove that went out at night. You kept it going while I pretended to sleep.', 'Terelj', 47.9895, 107.4625],
      ['Summer at Khövsgöl', 'You insisted on swimming in the cold lake. I waited on the shore with a blanket.', 'Khatgal', 50.4417, 100.1556],
      ['Our flat', 'Our first dinner, sitting on the floor of an empty room.', null, null, null],
      ['Your birthday', 'The cake leaned to one side and was still the best one.', null, null, null],
      ['Last Sunday', 'No plans at all, just a day together.', null, null, null]
    ],
    ow: [['Open when you miss me', "Look up. Wherever you are, it's the same sky."], ["Open when you can't sleep", 'Count down from a hundred. Somewhere around sixty I always start thinking of you.'], ["Open when we've had a fight", "I'm sorry. Come and find me. I'll put the kettle on."]]
  }
};

/** How each template looks in the shop and in "Start with example". */
export const DEMO_LOOK: Record<Template['slug'], Pick<DraftContent, 'flower' | 'table' | 'light' | 'paper'>> = {
  note: { flower: 'tulip', table: 'oak', light: 'day', paper: 'ivory' },
  letter: { flower: 'rose', table: 'oak', light: 'day', paper: 'blush' },
  garden: { flower: 'peony', table: 'oak', light: 'day', paper: 'sage' },
  heirloom: { flower: 'lily', table: 'walnut', light: 'candle', paper: 'ivory' }
};

/** Draft content for "Start with example": sample words, no photos (those are the sender's own). */
export function sampleContent(t: Template, lang: Lang): DraftContent {
  const c = copy[lang];
  const f = t.features;
  return {
    ...emptyContent(lang), ...DEMO_LOOK[t.slug],
    recipient: c.to, signature: c.from, body: [...c.body].slice(0, t.max_chars).join(''),
    moments: c.moments.slice(0, Math.min(t.max_moments, 6)).map((m, i) => ({
      id: 'ex' + i + Math.random().toString(36).slice(2, 7), title: m[0] as string, text: m[1] as string, date: '',
      photo: null, place: f.place && m[2] ? { name: m[2] as string, lat: m[3] as number, lng: m[4] as number } : null, song: ''
    })),
    openWhen: c.ow.slice(0, f.open_when).map(([title, body], i) => ({ id: 'ow' + i, title, body }))
  };
}

/** The shop's live demo: the real letter component with sample words and drawn sample photos. */
export function sampleView(t: Pick<Template, 'slug' | 'features' | 'max_moments'>, lang: Lang, look = DEMO_LOOK[t.slug]): LetterView {
  const c = copy[lang];
  const f: Features = t.features;
  const dates = ['2021-05-14', '2021-12-30', '2022-07-21', '2023-03-08', '2023-10-02', '2024-06-16'];
  return {
    lang, slug: t.slug, features: f, ...look,
    recipient: c.to, signature: c.from, body: c.body,
    moments: c.moments.slice(0, Math.min(t.max_moments, 6)).map((m, i) => ({
      id: 'demo-' + i, title: m[0] as string, text: m[1] as string, date: f.photos ? dates[i] : '',
      photoUrl: f.photos ? scene(i) : null, photo_x: 50, photo_y: 50, photo_zoom: 1,
      place: f.place && m[2] ? { name: m[2] as string, lat: m[3] as number, lng: m[4] as number } : null, song: ''
    })),
    openWhen: c.ow.slice(0, f.open_when).map(([title, body]) => ({ title, body })),
    voiceUrl: null, replied: false
  };
}
