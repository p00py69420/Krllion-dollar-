import Link from 'next/link';
import type { CSSProperties, ReactNode } from 'react';
import type { Lang } from '@/lib/types';
import { money } from '@/lib/i18n';
import { messengerUrl } from '@/lib/env';
import { EXAMPLES, storyBySlug } from '@/stories';
import { STORY_TIERS } from '@/stories/offer';
import { storyFonts } from '@/components/story/fonts';
import type { Story } from '@/stories/types';

const COPY = {
  mn: {
    kicker: 'Нэмэлт · Түүх сайт', title: 'Та хоёрын түүхийг вэб сайт болгоё',
    sub: 'Дурсгал + захидал дээрээ нэмж захиалаарай. Зураг, захидал, дуу, онцгой огноонуудаа илгээхэд бид гүйлгэх тусам нээгдэх, зөвхөн та хоёрт зориулсан түүхийг гараар бүтээнэ.',
    order: 'Messenger-ээр захиалах', see: 'Жишээ үзэх',
    examples: 'Жишээ түүхүүд', examplesSub: 'Гурвуулаа жинхэнэ сайт. Нээгээд, дуугаа асаагаад, аажуухан гүйлгээрэй.',
    inside: 'Түүхэнд юу багтах вэ',
    features: [
      ['Лацтай нээлт', 'Хүлээн авагч лацыг дарж нээнэ. Хөшиг сөхөгдөж, нэрс нь гэрэлтэн гарч ирнэ.'],
      ['3D бэлэг тэмдэг', 'Эргэлдэх алтан бөгж, дотроо гэрэлтэй шилэн зүрх, шилэн бүрхүүл доторх сарнай. Түүхийн турш дагаж явна.'],
      ['Өөрчлөгдөх тэнгэр', 'Өглөөнөөс үдэш, шөнө хүртэл. Гүйлгэх тусам өнгө нь та хоёрын түүхтэй хамт өөрчлөгдөнө.'],
      ['Кино хэсэг', 'Зургууд тань хар хүрээ, хальсны ширхэг, гэрлийн туяа, хадмал үгтэй кино мэт урсана.'],
      ['Өөрөө бичигдэх захидал', 'Нугалсан захидал дэлгэгдэж, мөр мөрөөрөө бичигдэн, лацаар битүүмжлэгдэнэ.'],
      ['Хөгжим, дууны эффект', 'Та хоёрын дуу эсвэл тусгайлан гаргасан аялгуу. Хуудас эргэх, хонх, оч гэх мэт зөөлөн эффектүүд.']
    ],
    how: 'Хэрхэн захиалах вэ',
    steps: [
      ['Бидэнтэй холбогдоно', 'Messenger-ээр бичиж, багцаа сонгоно. Ямар үйл явдал, хэзээ бэлэглэхээ хэлээрэй.'],
      ['Дурсамжаа илгээнэ', 'Зураг, захидлын үг, дуртай дуу, онцгой огноо, газар. Бүгдийг нэг дор.'],
      ['Бид бүтээнэ', 'Өнгө, үсэг, бэлэг тэмдгийг та хоёрт тааруулж сонгоод, урьдчилан харуулна.'],
      ['Холбоос, QR карт', 'Хувийн холбоос болон хэвлэх QR карт хүлээн авна. Хүссэн үедээ бэлэглээрэй.']
    ],
    prices: 'Нэмэлтийн үнэ', pricesSub: 'Дурсгал + захидлын үнэ дээр нэмэгдэнэ.', days: (d: number) => `${d} хоногт бэлэн`, choose: 'Энэ багцыг захиалах', popular: 'Ихэнх хүмүүс сонгодог',
    privacy: 'Сайт бүр хувийн холбоостой, хайлтын системд гарахгүй. Холбоосыг та л хуваалцана.'
  },
  en: {
    kicker: 'Add-on · Story site', title: 'Your story, made into a website',
    sub: 'Add it to your keepsake + letter. Send us your photos, letters, songs and the dates that matter, and we hand-build one story that unfolds as it is scrolled, made for the two of you and nobody else.',
    order: 'Order on Messenger', see: 'See the examples',
    examples: 'Example stories', examplesSub: 'All three are real sites. Open one, turn the sound on and scroll slowly.',
    inside: 'What goes into a story',
    features: [
      ['A sealed opening', 'They press the wax seal to open it. The curtain lifts and your names light up.'],
      ['A 3D keepsake', 'A turning gold ring, a glass heart with a light inside, or a rose under glass. It follows them through the story.'],
      ['A sky that changes', 'Morning to dusk to night. The colours shift with your story as they scroll.'],
      ['A film reel', 'Your photos play like a film, with letterbox bars, grain, light leaks and subtitles.'],
      ['A letter that writes itself', 'A folded letter opens, writes itself line by line, and is sealed with wax.'],
      ['Music and sound', 'Your song or a melody made for you, with soft paper, bell and sparkle sounds.']
    ],
    how: 'How ordering works',
    steps: [
      ['Message us', 'Write to us on Messenger and pick a package. Tell us the occasion and when you want to give it.'],
      ['Send your memories', 'Photos, the words of your letter, your song, special dates and places, all in one go.'],
      ['We make it', 'We match the colours, lettering and keepsake to the two of you and send you a preview.'],
      ['Link and QR card', 'You get a private link and a printable QR card. Give it whenever you are ready.']
    ],
    prices: 'Add-on prices', pricesSub: 'Added to the price of the keepsake + letter.', days: (d: number) => `Ready in ${d} days`, choose: 'Order this package', popular: 'Most chosen',
    privacy: 'Every site has a private link and is hidden from search engines. Only you decide who gets it.'
  }
};

/** Messenger when configured, otherwise the price list on this page. */
function OrderLink({ msg, className, children }: { msg: string | null; className: string; children: ReactNode }) {
  return msg
    ? <a href={msg} target="_blank" rel="noopener noreferrer" className={className}>{children}</a>
    : <a href="#st-prices" className={className}>{children}</a>;
}

/** Түүх сайт, the hand-made add-on, as part of the home page (there is no separate /stories page). */
export function StorySection({ lang }: { lang: Lang }) {
  const c = COPY[lang];
  const msg = messengerUrl();
  const examples = EXAMPLES.map(storyBySlug).filter((s): s is Story => !!s);

  return (
    <div id="stories" className="scroll-mt-20">
        <section className="relative overflow-hidden bg-[#16121c] text-[#f6efe6]" aria-labelledby="st-h">
          <div className="pointer-events-none absolute inset-0 opacity-60" style={{ background: 'radial-gradient(ellipse at 20% 0%, #5a2a3a 0%, transparent 55%), radial-gradient(ellipse at 90% 100%, #2a2a5c 0%, transparent 55%)' }} />
          <div className="relative mx-auto max-w-[1280px] px-6 pt-16 pb-20 lg:pt-24">
            <p className="text-[14px] font-semibold text-[#e9a7b6]">{c.kicker}</p>
            <h2 id="st-h" className="mt-3 max-w-[16ch] font-[family-name:var(--font-cormorant)] text-[clamp(2.6rem,6vw,5rem)] font-medium leading-[1.02] tracking-[-0.02em]">{c.title}</h2>
            <p className="mt-6 max-w-[52ch] text-[17px] leading-relaxed text-[#d9cfc4]">{c.sub}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <OrderLink msg={msg} className="inline-flex h-12 items-center rounded-pill bg-[#f6efe6] px-6 text-[15px] font-semibold text-[#16121c] hover:bg-white">{c.order}</OrderLink>
              <a href="#st-examples" className="inline-flex h-12 items-center rounded-pill border border-[#f6efe6]/40 px-6 text-[15px] font-medium hover:bg-white/10">{c.see}</a>
            </div>

            <ul id="st-examples" className="mt-16 grid gap-6 sm:grid-cols-3 scroll-mt-28" aria-label={c.examples}>
              {examples.map((s, i) => <Cover key={s.slug} s={s} tilt={[-2.5, 1.5, -1][i % 3]} />)}
            </ul>
            <p className="mt-6 text-[14px] text-[#bfb3a8]">{c.examplesSub}</p>
          </div>
        </section>

        <div className="mx-auto max-w-[1280px] px-6">
          <section className="py-20 grid gap-10 lg:grid-cols-[1fr_2fr]" aria-labelledby="st-inside">
            <h2 id="st-inside" className="text-display-lg font-semibold">{c.inside}</h2>
            <dl className="grid gap-x-10 gap-y-8 sm:grid-cols-2">
              {c.features.map(([t, d]) => (
                <div key={t}><dt className="text-title font-semibold">{t}</dt><dd className="mt-1 text-small text-muted">{d}</dd></div>
              ))}
            </dl>
          </section>

          <section className="py-20 border-t border-hairline" aria-labelledby="st-how">
            <h2 id="st-how" className="text-display-lg font-semibold">{c.how}</h2>
            <ol className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
              {c.steps.map(([t, d], i) => (
                <li key={t} className="flex gap-4">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-pill bg-surface-strong text-small font-semibold">{i + 1}</span>
                  <div><h3 className="text-title font-semibold">{t}</h3><p className="mt-1 text-small text-muted">{d}</p></div>
                </li>
              ))}
            </ol>
          </section>

          <section id="st-prices" className="py-20 border-t border-hairline scroll-mt-24" aria-labelledby="price-h">
            <h2 id="price-h" className="text-display-lg font-semibold">{c.prices}</h2>
            <p className="mt-2 text-small text-muted">{c.pricesSub}</p>
            <ul className="mt-8 grid gap-6 lg:grid-cols-3">
              {STORY_TIERS.map(tier => {
                const tc = tier[lang];
                return (
                  <li key={tier.id} className={`card p-6 flex flex-col ${tier.featured ? 'border-2 border-ink' : ''}`}>
                    {tier.featured && <p className="mb-3 self-start rounded-pill bg-surface-strong px-3 py-1 text-badge font-semibold">{c.popular}</p>}
                    <h3 className="text-display-sm font-semibold">{tc.name}</h3>
                    <p className="mt-2 text-display-lg font-semibold">+{money(tier.price)}</p>
                    <p className="text-small text-muted">{c.days(tier.days)}</p>
                    <ul className="mt-5 flex-1 divide-y divide-hairline-soft">
                      {tc.points.map(p => <li key={p} className="py-3 text-body">{p}</li>)}
                    </ul>
                    <OrderLink msg={msg} className={`mt-6 ${tier.featured ? 'btn-primary' : 'btn-secondary'}`}>{c.choose}</OrderLink>
                  </li>
                );
              })}
            </ul>
            <p className="mt-8 max-w-[60ch] text-small text-muted">{c.privacy}</p>
          </section>
        </div>
    </div>
  );
}

/** A story's cover, drawn in that story's own colours and lettering. */
function Cover({ s, tilt }: { s: Story; tilt: number }) {
  const f = storyFonts(s.theme.fonts);
  const sky = s.theme.sky;
  const last = sky[sky.length - 1];
  return (
    <li className={f.className} style={{ ...f.style, '--tilt': `${tilt}deg` } as CSSProperties}>
      <Link href={`/s/${s.slug}`} className="group block rounded-[18px] focus-visible:outline-offset-4">
        <div className="relative aspect-[3/4] overflow-hidden rounded-[18px] shadow-[0_30px_60px_-20px_rgba(0,0,0,.7)] transition-transform duration-500 ease-out [transform:rotate(var(--tilt))] group-hover:[transform:rotate(0deg)_translateY(-8px)]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={s.showcase?.cover} alt="" className="absolute inset-0 h-full w-full object-cover transition-transform duration-[1.2s] ease-out group-hover:scale-105" />
          <div className="absolute inset-0" style={{ background: `linear-gradient(180deg, transparent 30%, ${last.top}ee 100%)` }} />
          <div className="absolute inset-x-0 bottom-0 p-6" style={{ color: last.ink }}>
            <p className="text-[14px] opacity-80 italic" style={{ fontFamily: 'var(--f-body)' }}>{s.showcase?.occasion}</p>
            <p className="mt-1 text-[clamp(2rem,3.2vw,2.8rem)] leading-[1.02]" style={{ fontFamily: 'var(--f-display)' }}>{s.couple[0]} <span style={{ fontFamily: 'var(--f-hand)', color: s.theme.glow }}>&amp;</span> {s.couple[1]}</p>
          </div>
        </div>
        <p className="mt-4 text-[14px] leading-relaxed text-[#d9cfc4]">{s.showcase?.blurb}</p>
      </Link>
    </li>
  );
}
