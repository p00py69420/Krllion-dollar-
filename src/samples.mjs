// Sample content for demos and storefront previews. Photo refs are files in media/photos.
export const samples = {
en: {
  note: { to: 'Saraa', from: 'Temuulen',
    message: "Morning, my love. There's milk tea in the red thermos and the last two buuz are yours. I counted.\n\nTake your scarf, the wind is sharp today. Home by seven. Always together." },
  letter: { to: 'Saraa', from: 'Temuulen', paper: 'ivory', place: 'Darkhan, 2 December', postmark: 'Darkhan',
    message: "It's my third week in Darkhan and I still reach for your cup in the morning.\n\nThe work is good. The flat is small and the heating knocks all night like it wants to be let in. I've started walking home along the river, because it's the only place here that feels as wide as home.\n\nI found the photo of us at the lake in my bag. You must have put it there. I laughed so loudly on the bus that a grandmother gave me a sweet.\n\nTwenty-six more days. I'm crossing them off on the calendar you made me take. When I'm back I want the long way home, through the hills, windows down even if it's cold.\n\nLook after yourself. Eat properly, not just bread over the sink.",
    photos: [{ file: 'p12', caption: 'Our first summer, Terelj' }, { file: 'p05', caption: "Snow at your mother's" }, { file: 'p11', caption: 'The lake, the day you swam' }] },
  keepsake: { to: 'For Saraa', from: 'Temuulen', title: 'Our first year', voiceLabel: 'A message in my voice',
    photos: [{ file: 'p02', caption: 'The road to Terelj' }, { file: 'p01', caption: 'The evening we got lost' }, { file: 'p05', caption: "Grandmother's ger, January" },
      { file: 'p09', caption: 'The night the stove went out' }, { file: 'p03', caption: 'Walking home, minus thirty' }, { file: 'p08', caption: 'Spring, finally' },
      { file: 'p04', caption: 'Your birthday sunset' }, { file: 'p11', caption: 'Khövsgöl' }, { file: 'p06', caption: 'The long drive south' }, { file: 'p10', caption: 'Last Sunday' }],
    chapters: [
      { title: 'How we met', text: "You asked me to hold your place in the queue and never came back for it. I waited forty minutes. You came back with two ice creams and said you'd forgotten which one I'd like.\n\nI still don't know if that was a plan.", photos: [0, 1] },
      { title: 'Our first winter', text: "Minus thirty-two, your grandmother's ger, and a stove that went out at three in the morning. You kept it going with one hand and held the torch with the other while I pretended to be asleep.", photos: [2, 3, 4] },
      { title: 'Our year', text: "Spring arrived late and all at once. We drove until the road ran out, twice. You learned to make my mother's tsuivan and told her it was better than hers. She agreed, which nobody believes.", photos: [5, 6, 7, 8, 9] }],
    closing: "Thank you for a year that felt like coming home. Here's to every year after this one." },
  heirloom: { to: 'For Saraa', from: 'Temuulen', title: 'Our night sky', voiceLabel: 'A message in my voice', chaptersTitle: 'Our story',
    photos: ['p03', 'p02', 'p01', 'p05', 'p09', 'p08', 'p04', 'p11', 'p06', 'p10', 'p07', 'p12'].map(file => ({ file })),
    stars: [
      { photo: 0, caption: 'The bus stop where you laughed at my hat', when: 'Autumn 2019' }, { photo: 1, caption: 'Our first trip out of the city', when: 'May 2020' },
      { photo: 2, caption: 'The evening we got lost and stayed lost', when: 'July 2020' }, { photo: 3, caption: "Your grandmother's ger, the first winter", when: 'January 2021' },
      { photo: 4, caption: 'The night the stove went out', when: 'January 2021' }, { photo: 5, caption: 'You, in a field of flowers, sneezing', when: 'June 2021' },
      { photo: 6, caption: 'The sunset we watched instead of the film', when: 'August 2022' }, { photo: 7, caption: 'The lake, the day you swam', when: 'July 2023' },
      { photo: 8, caption: 'The long drive south', when: 'September 2023' }, { photo: 9, caption: 'Our first flat, empty and ours', when: 'March 2024' },
      { photo: 10, caption: 'The evening I asked you', when: 'October 2025' }, { photo: 11, caption: 'Last summer, Terelj', when: 'July 2026' }],
    chapters: [
      { title: 'Before', text: "For a long time I thought being careful was the same as being happy. Then you sat next to me on the number 7 bus and laughed at my hat for eleven stops." },
      { title: 'Since', text: "Since then: two flats, one very small car, three winters in the countryside, and more arguments about the thermostat than I can count. I wouldn't trade a single one." }],
    openWhen: [
      { title: 'Open when you miss me', text: "Look up. Wherever you are, it's the same sky I'm under. I'm probably thinking of you right now, and also about lunch." },
      { title: "Open when you can't sleep", text: "Count backwards from a hundred, the way you taught me. Somewhere around sixty I always lose count and start thinking about you instead. Try it." },
      { title: "Open when we've had a fight", text: "I'm sorry, even if I was right. Especially if I was right. Come and find me. I'll put the kettle on." },
      { title: "Open when it's your birthday", text: "Another year of you. The world got luckier, and so did I. Wear the good earrings." }],
    letterTitle: 'The long letter',
    letter: "I've started this letter eleven times. Every version tried to fit everything in, and every version was too small.\n\nSo here is something smaller and truer. When I think of the best days of my life, you are in all of them. Not standing at the centre, but somewhere at the side of the picture, holding the thermos, telling me to put my hat on.\n\nYou taught me that love isn't a big feeling you wait for. It's the small one you choose again every morning. You chose me on the bus, on the cold nights, in the empty flat, and on the evening I finally found the words.\n\nI hope this page is something you keep. Open it when you need to, and when you don't. Every star on it is a day I'm grateful for, and there's room in the sky for a lot more.\n\nThank you for every one of them." }
},
mn: {
  note: { to: 'Сараа', from: 'Тэмүүлэн',
    message: "Өглөөний мэнд, хайрт минь. Үргэлж хамт.\n\nУлаан термосонд сүүтэй цай байгаа, сүүлийн хоёр бууз чинийх. Би тоолчихсон.\n\nОроолтоо аваарай, өнөөдөр салхи ширүүн байна. Долоон цагт гэртээ ирнэ." },
  letter: { to: 'Сараа', from: 'Тэмүүлэн', paper: 'ivory', place: 'Дархан, 12-р сарын 2', postmark: 'Дархан',
    message: "Дарханд ирээд гурав дахь долоо хоног болж байна, гэтэл өглөө бүр чиний аягыг хайсаар л.\n\nАжил сайн байна. Байр жижигхэн, халаалт нь шөнөжин тогшоод, дотогшоо орохыг хүссэн юм шиг. Гэр лүүгээ голын эргээр алхаж харьдаг болсон. Энд гэрийнх шиг уудам санагддаг ганц газар тэр.\n\nЦүнхнээсээ нуурын эрэг дээр авахуулсан зургийг маань олсон. Чи л хийчихсэн байх. Автобусанд тэгтлээ чанга инээсэн чинь нэг эмээ надад чихэр өгсөн.\n\nДахиад хорин зургаан өдөр. Чиний заавал авч яв гэсэн хуанли дээр өдөр бүрийг зурж байна. Буцаж ирэхээрээ толгодоор тойруулж, цонхоо онгойлгоод, хүйтэн ч байсан урт замаар харимаар байна.\n\nӨөрийгөө сайн харж байгаарай. Зөвхөн угаалтуурын дэргэд талх зажилж болохгүй шүү.",
    photos: [{ file: 'p12', caption: 'Анхны зун, Тэрэлж' }, { file: 'p05', caption: 'Ээжийнд чинь орсон цас' }, { file: 'p11', caption: 'Чиний сэлсэн нуур' }] },
  keepsake: { to: 'Сараадаа', from: 'Тэмүүлэн', title: 'Бидний анхны жил', voiceLabel: 'Миний дуу хоолойгоор',
    photos: [{ file: 'p02', caption: 'Тэрэлжийн зам' }, { file: 'p01', caption: 'Төөрсөн тэр орой' }, { file: 'p05', caption: 'Эмээгийн гэр, 1-р сар' },
      { file: 'p09', caption: 'Зуух унтарсан шөнө' }, { file: 'p03', caption: 'Хасах гучинд гэр лүүгээ' }, { file: 'p08', caption: 'Эцэст нь хавар' },
      { file: 'p04', caption: 'Төрсөн өдрийн чинь нар жаргалт' }, { file: 'p11', caption: 'Хөвсгөл' }, { file: 'p06', caption: 'Урагшаа урт аялал' }, { file: 'p10', caption: 'Өнгөрсөн ням гараг' }],
    chapters: [
      { title: 'Бид хэрхэн танилцсан', text: "Чи надаас дараалалд зогсож байгаарай гээд эргэж ирээгүй. Би дөчин минут хүлээсэн. Чи хоёр зайрмагтай буцаж ирээд аль нь надад таалагдахыг мартчихлаа гэсэн.\n\nТэр чинь төлөвлөгөө байсан уу, одоо хүртэл мэдэхгүй.", photos: [0, 1] },
      { title: 'Анхны өвөл', text: "Хасах гучин хоёр хэм, эмээгийн чинь гэр, шөнийн гурван цагт унтарсан зуух. Чи нэг гараараа зуухаа түлж, нөгөөгөөрөө гар чийдэн барьж байхад би унтаж байгаа дүр эсгэсэн.", photos: [2, 3, 4] },
      { title: 'Бидний жил', text: "Хавар оройтож, гэнэт нэг мөсөн ирсэн. Бид зам дуустал хоёр удаа явсан. Чи ээжийн минь цуйванг хийж сураад, түүнийхээс амттай гэж хэлсэн. Ээж ч зөвшөөрсөн. Үүнийг хэн ч итгэдэггүй юм.", photos: [5, 6, 7, 8, 9] }],
    closing: "Гэртээ ирсэн юм шиг санагдсан энэ жилд баярлалаа. Цаашдын бүх жилүүдийн төлөө." },
  heirloom: { to: 'Сараадаа', from: 'Тэмүүлэн', title: 'Бидний оддын тэнгэр', voiceLabel: 'Миний дуу хоолойгоор', chaptersTitle: 'Бидний түүх',
    photos: ['p03', 'p02', 'p01', 'p05', 'p09', 'p08', 'p04', 'p11', 'p06', 'p10', 'p07', 'p12'].map(file => ({ file })),
    stars: [
      { photo: 0, caption: 'Миний малгайг хараад инээсэн автобусны буудал', when: '2019 оны намар' }, { photo: 1, caption: 'Хотоос гарсан анхны аялал', when: '2020 оны 5-р сар' },
      { photo: 2, caption: 'Төөрөөд, төөрсөн хэвээр үлдсэн орой', when: '2020 оны 7-р сар' }, { photo: 3, caption: 'Эмээгийн чинь гэр, анхны өвөл', when: '2021 оны 1-р сар' },
      { photo: 4, caption: 'Зуух унтарсан шөнө', when: '2021 оны 1-р сар' }, { photo: 5, caption: 'Цэцэгтэй талбайд найтааж байсан чи', when: '2021 оны 6-р сар' },
      { photo: 6, caption: 'Кино үзэхийн оронд харсан нар жаргалт', when: '2022 оны 8-р сар' }, { photo: 7, caption: 'Чиний сэлсэн нуур', when: '2023 оны 7-р сар' },
      { photo: 8, caption: 'Урагшаа урт аялал', when: '2023 оны 9-р сар' }, { photo: 9, caption: 'Хоосон, гэхдээ бидний анхны байр', when: '2024 оны 3-р сар' },
      { photo: 10, caption: 'Би чамаас асуусан тэр орой', when: '2025 оны 10-р сар' }, { photo: 11, caption: 'Өнгөрсөн зун, Тэрэлж', when: '2026 оны 7-р сар' }],
    chapters: [
      { title: 'Өмнө нь', text: "Удаан хугацаанд болгоомжтой байх нь аз жаргалтай байхтай адил гэж бодож явсан. Тэгтэл чи 7-р автобусанд хажууд минь суугаад, арван нэгэн буудал турш миний малгайг хараад инээсэн." },
      { title: 'Тэгснээс хойш', text: "Тэгснээс хойш хоёр байр, нэг жижигхэн машин, хөдөө өнгөрүүлсэн гурван өвөл, халаалтын төлөө тоолж барашгүй маргаан. Аль нэгийг нь ч юугаар ч солихгүй." }],
    openWhen: [
      { title: 'Намайг санахдаа нээгээрэй', text: "Дээшээ хар. Хаана ч байсан бид нэг л тэнгэр дор байна. Би яг одоо чамайг, бас өдрийн хоолоо бодож байгаа байх." },
      { title: 'Нойр хүрэхгүй үедээ нээгээрэй', text: "Чиний зааснаар зуунаас доош тоол. Жаран орчимд хүрээд би үргэлж тоогоо алдаж, чамайг бодож эхэлдэг. Туршаад үз." },
      { title: 'Муудалцсан үедээ нээгээрэй', text: "Уучлаарай, би зөв байсан ч гэсэн. Ялангуяа зөв байсан бол. Намайг ирж олоорой. Би цай буцалгаад хүлээж байя." },
      { title: 'Төрсөн өдрөөрөө нээгээрэй', text: "Чамтай бас нэг жил. Дэлхий азтай болсон, би ч бас. Сайхан ээмгээ зүүгээрэй." }],
    letterTitle: 'Урт захидал',
    letter: "Энэ захидлыг арван нэгэн удаа эхэлсэн. Хувилбар бүр бүгдийг багтаах гэж оролдоод, хэтэрхий жижигхэн болчихдог байсан.\n\nТиймээс арай жижиг ч илүү үнэн зүйл бичье. Амьдралынхаа хамгийн сайхан өдрүүдийг бодоход тэр бүхэнд чи байдаг. Яг голд биш, зургийн нэг талд термос бариад, малгайгаа өмс гэж надад хэлж зогсож байдаг.\n\nХайр бол хүлээж суудаг том мэдрэмж биш гэдгийг чи надад заасан. Өглөө бүр дахин сонгодог жижигхэн мэдрэмж юм. Чи намайг автобусанд, хүйтэн шөнөдөө, хоосон байранд, эцэст нь үгээ олсон тэр орой сонгосон.\n\nЭнэ хуудсыг хадгалаасай гэж хүсэж байна. Хэрэгтэй үедээ ч, хэрэггүй үедээ ч нээгээрэй. Од бүр нь миний талархдаг нэг өдөр, тэнгэрт дахиад олон одны зай бий.\n\nТэр бүхний төлөө баярлалаа." }
}};
