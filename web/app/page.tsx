import { Header } from '@/components/shop/Header';
import { Footer } from '@/components/shop/Footer';
import { Demo } from '@/components/shop/Demo';
import { Start } from '@/components/shop/Start';
import { MyDrafts } from '@/components/shop/MyDrafts';
import { StorySection } from '@/components/shop/StorySection';
import { currentOffer } from '@/lib/shop';
import { shortDate } from '@/lib/product';
import { getLang } from '@/lib/lang';
import { t, money } from '@/lib/i18n';

export const dynamic = 'force-dynamic';

/** The shop: one product. A live letter to try, the price from admin settings, everything included. */
export default async function Home() {
  const [offer, lang] = await Promise.all([currentOffer(), getLang()]);
  const d = t(lang);
  const included = [d.keepsakeIncl, d.momentsUpTo, d.musicIncl, d.feature.password, d.feature.countdown, d.feature.voice, d.feature.open_when, d.feature.reply, d.feature.day_night];
  return (
    <>
      <Header />
      <main className="mx-auto max-w-[1280px] px-6">
        {offer.banner && <p className="mt-6 rounded-card border border-accent/40 bg-accent/10 px-4 py-3 text-small font-medium text-ink" role="note">🎄 {lang === 'en' ? offer.banner.en : offer.banner.mn}</p>}
        <section className="pt-12 pb-20 lg:pt-20" aria-labelledby="h">
          <h1 id="h" className="text-display-xl max-w-[15ch]">{d.heroTitleK}</h1>
          <p className="mt-5 mb-12 max-w-[54ch] text-[17px] leading-relaxed text-muted">{d.heroSubK}</p>
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_380px] items-start">
            <Demo lang={lang} />
            <aside className="card shadow-float p-7 lg:sticky lg:top-28">
              <h2 className="text-display-sm">{d.productName}</h2>
              {offer.keepsakePrice != null ? (
                <>
                  <p className="mt-3 font-[family-name:var(--font-display)] text-[2.75rem] leading-none font-semibold text-accent">{money(offer.keepsakePrice)}</p>
                  {offer.readyOn && <p className="mt-2 text-small text-muted">{d.readyAround(shortDate(offer.readyOn))}</p>}
                </>
              ) : <p className="mt-1 text-small text-muted">{d.soonNoPrice}</p>}
              {offer.digitalPrice != null && <p className="mt-2 text-small">{d.kindDigital}: <span className="font-semibold">{money(offer.digitalPrice)}</span></p>}
              <h3 className="mt-7 text-small font-semibold text-body">{d.everything}</h3>
              <ul className="mt-1 divide-y divide-hairline-soft">
                {included.map(x => <li key={x} className="flex gap-3 py-2.5 text-small text-body"><span aria-hidden="true" className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />{x}</li>)}
              </ul>
              <p className="mt-2 text-caption text-muted">{d.noTiers}</p>
              <Start lang={lang} />
            </aside>
          </div>
        </section>
        <MyDrafts title={d.myDrafts} cont={d.continueDraft} ordersTitle={d.orderCode} />
        <section className="py-20 border-t border-hairline" aria-labelledby="how">
          <h2 id="how" className="text-display-lg">{d.howTitle}</h2>
          <ol className="mt-10 grid gap-10 sm:grid-cols-3">
            {d.howK.map(([title, body], i) => (
              <li key={i} className="flex gap-4">
                <span className="font-[family-name:var(--font-display)] text-[2.75rem] leading-[.8] text-accent">{i + 1}</span>
                <div><h3 className="text-title font-semibold">{title}</h3><p className="mt-1.5 text-small text-muted">{body}</p></div>
              </li>
            ))}
          </ol>
        </section>
        <section className="py-20 border-t border-hairline grid gap-4 sm:grid-cols-[1fr_2fr]" aria-labelledby="priv">
          <h2 id="priv" className="text-display-lg">{d.privacyTitle}</h2>
          <p className="text-body text-body max-w-[60ch]">{d.privacyBody}</p>
        </section>
      </main>
      <StorySection lang={lang} />
      <Footer lang={lang} />
    </>
  );
}
