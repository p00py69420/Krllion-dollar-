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
        {offer.banner && <p className="mt-4 rounded-btn border-2 border-accent bg-accent/10 p-3 text-small font-semibold" role="note">🎄 {lang === 'en' ? offer.banner.en : offer.banner.mn}</p>}
        <section className="pt-8 pb-16" aria-labelledby="h">
          <h1 id="h" className="text-display-xl font-bold max-w-[22ch]">{d.heroTitleK}</h1>
          <p className="mt-2 mb-8 text-body text-muted max-w-[60ch]">{d.heroSubK}</p>
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_380px] items-start">
            <Demo lang={lang} />
            <aside className="card shadow-float p-6 lg:sticky lg:top-28">
              <h2 className="text-title font-semibold">{d.productName}</h2>
              {offer.keepsakePrice != null ? (
                <>
                  <p className="mt-1 text-display-sm font-semibold">{money(offer.keepsakePrice)}</p>
                  {offer.readyOn && <p className="text-small text-muted">{d.readyAround(shortDate(offer.readyOn))}</p>}
                </>
              ) : <p className="mt-1 text-small text-muted">{d.soonNoPrice}</p>}
              {offer.digitalPrice != null && <p className="mt-2 text-small">{d.kindDigital}: <span className="font-semibold">{money(offer.digitalPrice)}</span></p>}
              <h3 className="mt-6 text-small font-semibold">{d.everything}</h3>
              <ul className="mt-1 divide-y divide-hairline-soft">
                {included.map(x => <li key={x} className="py-2 text-small">{x}</li>)}
              </ul>
              <p className="mt-2 text-caption text-muted">{d.noTiers}</p>
              <Start lang={lang} />
            </aside>
          </div>
        </section>
        <MyDrafts title={d.myDrafts} cont={d.continueDraft} ordersTitle={d.orderCode} />
        <section className="py-16 border-t border-hairline" aria-labelledby="how">
          <h2 id="how" className="text-display-sm font-semibold">{d.howTitle}</h2>
          <ol className="mt-6 grid gap-6 sm:grid-cols-3">
            {d.howK.map(([title, body], i) => (
              <li key={i} className="flex gap-4">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-pill bg-surface-strong text-small font-semibold">{i + 1}</span>
                <div><h3 className="text-title font-semibold">{title}</h3><p className="mt-1 text-small text-muted">{body}</p></div>
              </li>
            ))}
          </ol>
        </section>
        <section className="py-16 border-t border-hairline grid gap-4 sm:grid-cols-[1fr_2fr]" aria-labelledby="priv">
          <h2 id="priv" className="text-display-sm font-semibold">{d.privacyTitle}</h2>
          <p className="text-body text-body max-w-[60ch]">{d.privacyBody}</p>
        </section>
      </main>
      <StorySection lang={lang} />
      <Footer lang={lang} />
    </>
  );
}
