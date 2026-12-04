import type { Story } from '../types';

const p = (f: string) => `/stories/saraa-temuulen/${f}`;

/** Example: a proposal. Golden steppe morning → dusk with sky lanterns → night. A gold ring. */
const story: Story = {
  slug: 'saraa-temuulen',
  lang: 'mn',
  title: 'Сараад',
  couple: ['Сараа', 'Тэмүүлэн'],
  monogram: 'С Т',
  theme: {
    sky: [
      { top: '#F8E2BF', bottom: '#F2C395', ink: '#3A2218' },
      { top: '#F3BE8E', bottom: '#E89B70', ink: '#3A1C14' },
      { top: '#8E4766', bottom: '#D9785F', ink: '#FFF1E2' },
      { top: '#14173A', bottom: '#2A2350', ink: '#F4E6D2' }
    ],
    accent: '#9C2F2B',
    glow: '#FFC983',
    paper: '#FBF3E6',
    paperInk: '#3B2A20',
    fonts: { display: 'alegreya', body: 'lora', hand: 'marck' },
    particles: 'embers',
    grain: 0.55,
    leaks: true
  },
  artifact: { kind: 'ring', metal: '#E9C27B', gem: '#FFFFFF' },
  music: { generative: 'steppe', title: 'Талын салхи' },
  intro: { line: 'Зөвхөн чамд зориулав', button: 'Нээх' },
  sections: [
    { type: 'hero', kicker: '2021 оны тавдугаар сараас хойш', subtitle: 'Дөрвөн жил, нэг асуулт' },
    {
      type: 'chapter', artifact: 'left', title: 'Анх танилцсан өдөр', date: '2021.05.14', place: 'Улсын их дэлгүүрийн өмнө',
      text: 'Чи надаас дараалалд зогсож байгаарай гээд алга болсон. Би дөчин минут хүлээсэн. Чи хоёр зайрмагтай буцаж ирээд аль нь надад таалагдахыг мэдэхгүй байсан гэсэн.\n\nТэр чинь төлөвлөгөө байсан уу, одоо хүртэл мэдэхгүй. Гэхдээ тэр өдрөөс хойш би дараалалд зогсох дуртай болсон.',
      photos: [{ src: p('p02-city.webp'), caption: 'Тэр орой хот гэрэлтэй байсан' }]
    },
    { type: 'quote', artifact: 'small', text: 'Чамтай хамт байхад хот хүртэл тал шиг уужим санагддаг.', by: 'Тэмүүлэн' },
    {
      type: 'chapter', artifact: 'right', align: 'right', title: 'Анхны өвөл', date: '2021.12.30', place: 'Тэрэлж',
      text: 'Хасах гучин хоёр хэм, эмээгийн чинь гэр, шөнийн гурван цагт унтарсан зуух. Чи нэг гараараа галаа түлж, нөгөөгөөрөө гар чийдэн барьж байхад би унтаж байгаа дүр эсгэсэн.\n\nЧи мэдэж байсан. Тэгээд ч хөнжлөө над руу илүү татаж өгсөн.',
      photos: [{ src: p('p03-winter.webp'), caption: 'Эмээгийн гэр' }, { src: p('p07-home.webp'), caption: 'Галын дэргэд' }]
    },
    {
      type: 'film', artifact: 'hidden', title: 'Бидний зун',
      frames: [
        { photo: { src: p('p04-khuvsgul.webp') }, line: 'Хөвсгөл. Чи хүйтэн усанд орно гээд зөрүүдэлсэн.' },
        { photo: { src: p('p05-gobi.webp') }, line: 'Говь. Манхан дээр нар жаргахыг гурван цаг хүлээсэн.' },
        { photo: { src: p('p08-spring.webp') }, line: 'Тэгээд хавар. Бүх зүйл дахиад ногоороод.' }
      ]
    },
    {
      type: 'polaroids', artifact: 'hidden', title: 'Хадгалсан агшнууд', text: 'Зураг дээр дарвал томорно.',
      photos: [
        { src: p('p01-steppe.webp'), caption: 'Тэрэлжийн зам' },
        { src: p('p04-khuvsgul.webp'), caption: 'Хатгал, 7-р сар' },
        { src: p('p05-gobi.webp'), caption: 'Хонгорын элс' },
        { src: p('p08-spring.webp'), caption: 'Эцэст нь хавар' },
        { src: p('p07-home.webp'), caption: 'Зуух унтраагүй шөнө' }
      ]
    },
    { type: 'counter', artifact: 'small', since: '2021-05-14', before: 'Бид хамт байсаар', after: 'Тэдгээрийн нэг бүр нь надад үнэтэй.' },
    {
      type: 'letter', artifact: 'hidden', to: 'Сараа минь,', from: 'Тэмүүлэн', place: 'Улаанбаатар', date: '2025 оны намар',
      text: 'Би чамд хэлэх гэсэн зүйлээ дөрвөн жил цуглуулсан. Термосонд үлдээсэн сүүтэй цай, хаалганы дэргэд тавьсан ороолт, хоёулаа инээгээд зогсож чадахгүй болсон тэр олон орой.\n\nЧи миний өдөр бүрийг гэр шиг болгосон. Хаана ч байсан, чамтай хамт бол би гэртээ байна.\n\nТэгэхээр өнөө орой би чамаас нэг юм асуух гэж байна.'
    },
    {
      type: 'chapter', artifact: 'right', align: 'right', title: 'Өнөө орой', date: 'Яг одоо', place: 'Чиний хамгийн дуртай толгой дээр',
      text: 'Тэнгэрт хөөргөсөн дэнлүү бүр бидний нэг дурсамж. Тоолоод үз: яг дөчин долоо. Тэр зайрмагтай өдрөөс хойших хамгийн сайхан өдрүүд.',
      photos: [{ src: p('p06-dusk.webp'), caption: 'Дэнлүүнүүд' }]
    },
    { type: 'finale', artifact: 'center', title: 'Надтай гэрлэх үү?', text: 'Хариугаа надад шууд хэлээрэй. Эргээд хар, би яг чиний ард байна.', signature: 'Тэмүүлэн', ask: { yes: 'Тийм!', no: 'Үгүй', after: 'Би чамд хайртай. Одоо эргээд хар.' } }
  ],
  showcase: { occasion: 'Гэрлэх санал', blurb: 'Өглөөний тал нутгаас дэнлүүтэй шөнө хүртэл. Төгсгөлд нь эргэлдэх алтан бөгж.', cover: p('p06-dusk.webp') }
};

export default story;
