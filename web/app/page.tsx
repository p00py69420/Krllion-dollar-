import { Header } from '@/components/shop/Header';
import { Footer } from '@/components/shop/Footer';
import { Gallery } from '@/components/shop/Gallery';
import { MyDrafts } from '@/components/shop/MyDrafts';
import { listTemplates } from '@/lib/server';
import { getLang } from '@/lib/lang';
import { t } from '@/lib/i18n';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const [templates, lang] = await Promise.all([listTemplates(), getLang()]);
  const d = t(lang);
  return (
    <>
      <Header />
      <main className="mx-auto max-w-[1280px] px-6">
        <section className="pt-8 pb-16" aria-labelledby="h">
          <h1 id="h" className="text-display-xl font-bold">{d.heroTitle}</h1>
          <p className="mt-1 mb-6 text-body text-muted max-w-[60ch]">{d.heroSub}</p>
          <Gallery templates={templates} lang={lang} />
        </section>
        <MyDrafts title={d.myDrafts} cont={d.continueDraft} ordersTitle={d.orderCode} />
        <section className="py-16 border-t border-hairline" aria-labelledby="how">
          <h2 id="how" className="text-display-sm font-semibold">{d.howTitle}</h2>
          <ol className="mt-6 grid gap-6 sm:grid-cols-3">
            {d.how.map(([title, body], i) => (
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
      <Footer lang={lang} />
    </>
  );
}
