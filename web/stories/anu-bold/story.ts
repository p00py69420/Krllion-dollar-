import type { Story } from '../types';

const p = (f: string) => `/stories/anu-bold/${f}`;

/** Example: a 5th anniversary. Deep night sky, a glass heart full of light, memories as a constellation. */
const story: Story = {
  slug: 'anu-bold',
  lang: 'mn',
  title: 'Ануд',
  couple: ['Ану', 'Болд'],
  monogram: 'А Б',
  theme: {
    sky: [
      { top: '#0A0D2B', bottom: '#1B1F52', ink: '#EDE6FF' },
      { top: '#121640', bottom: '#2E2463', ink: '#F1E9FF' },
      { top: '#071528', bottom: '#103047', ink: '#E2F4F2' },
      { top: '#2B2F6B', bottom: '#C9839C', ink: '#FFF3EE' }
    ],
    accent: '#E7C58A',
    glow: '#B9A4FF',
    paper: '#F3EEFA',
    paperInk: '#2A2440',
    fonts: { display: 'prata', body: 'lora', hand: 'caveat' },
    particles: 'fireflies',
    grain: 0.4,
    leaks: false
  },
  artifact: { kind: 'heart', color: '#FF9EC4' },
  music: { generative: 'night', title: 'Мянган од' },
  intro: { line: 'Таван жилийн ойн бэлэг', button: 'Нээх' },
  sections: [
    { type: 'hero', kicker: 'Таван жил', subtitle: 'Бидний тэнгэрт од бүр нэг дурсамж' },
    { type: 'quote', artifact: 'small', text: 'Чамайг анх харсан шөнө би одод тоолохоо больсон. Нэг нь л хангалттай байсан.' },
    {
      type: 'sky', artifact: 'hidden', title: 'Бидний од эрхэс', text: 'Од бүр дээр дарж үзээрэй.',
      stars: [
        { label: 'Анхны уулзалт', date: '2020.10.03', text: 'Номын санд чи миний суудал дээр суучихсан байсан.' },
        { label: 'Анхны аялал', date: '2021.07', text: 'Майхан нурсан. Бид машин дотор унтсан.' },
        { label: 'Хотын дээвэр', date: '2022.02', text: 'Хасах хорин хэмд дээвэр дээр сар харсан.' },
        { label: 'Гал', date: '2022.08', text: 'Чи гитар тоглож чадахгүй гэдгээ тэр шөнө хүлээсэн.' },
        { label: 'Далай', date: '2023.06', text: 'Анх удаа далай харсан чиний царай.' },
        { label: 'Гэр бүл', date: '2024.09.14', text: 'Тийм гэж хэлсэн өдөр.' },
        { label: 'Өнөөдөр', date: '2025.10.03', text: 'Тав дахь жил. Од бүр хэвээрээ.' }
      ]
    },
    {
      type: 'chapter', artifact: 'left', title: 'Хотын дээвэр дээр', date: '2022.02.11', place: 'Сансар',
      text: 'Чи "сар яг бидний дээр байна" гэж хэлэхэд би чиний нүүрэн дээр тусах гэрлийг л харж байсан.\n\nХоёулаа даарсан, хоёулаа буухыг хүсээгүй.',
      photos: [{ src: p('p02-rooftop.webp'), caption: 'Сансарын дээвэр' }]
    },
    {
      type: 'film', artifact: 'hidden', title: 'Шөнийн аялалууд',
      frames: [
        { photo: { src: p('p01-milky.webp') }, line: 'Тэрхүү сүүн зам. Чи "энэ үнэхээр байдаг юм уу" гэж асуусан.' },
        { photo: { src: p('p03-aurora.webp') }, line: 'Хойд зүгт тэнгэр ногоороод. Бид хоёулаа дуугүй болсон.' },
        { photo: { src: p('p04-campfire.webp') }, line: 'Галын дэргэд. Дуу нь буруу, үг нь зөв.' },
        { photo: { src: p('p05-moonsea.webp') }, line: 'Далай дээрх сар. Анх удаа.' }
      ]
    },
    {
      type: 'chapter', artifact: 'right', align: 'right', title: 'Цастай орой', date: '2024.12.24', place: 'Улаанбаатар',
      text: 'Гэрэлт чимэглэлийн доор чи гараа халаасандаа хийгээд над руу эргэж харсан. Тэр мөчид би бүх зүйлээ мэдсэн.',
      photos: [{ src: p('p06-snow.webp'), caption: 'Анхны цас' }, { src: p('p07-dawn.webp'), caption: 'Үүр цайх' }]
    },
    { type: 'counter', artifact: 'small', since: '2020-10-03', before: 'Чамтай хамт', after: 'Дараагийн таван жилд ч гэсэн.' },
    {
      type: 'letter', artifact: 'hidden', to: 'Ану,', from: 'Болд', date: '2025.10.03',
      text: 'Таван жилийн өмнө чи миний суудал дээр суучихсан байсан. Би чамайг босгох гэж очоод, хажууд чинь суугаад үлдсэн.\n\nТэр цагаас хойш миний тэнгэр хэзээ ч харанхуй байгаагүй. Чи бол миний хамгийн тод од.\n\nДахиад мянган шөнө чамтай хамт тэнгэр ширтмээр байна.'
    },
    { type: 'finale', artifact: 'center', title: 'Ойн баярын мэнд, хайрт минь', text: 'Энэ зүрх чамд. Таван жилийн гэрэл бүгд дотор нь бий.', signature: 'Болд', ask: { yes: 'Би ч бас хайртай', after: 'Дараагийн таван жил ч гэсэн хамтдаа.' } }
  ],
  showcase: { occasion: 'Жилийн ой', blurb: 'Дурсамж бүр од болж гэрэлтэнэ. Дотроо гэрэлтэй шилэн зүрх.', cover: p('p01-milky.webp') }
};

export default story;
