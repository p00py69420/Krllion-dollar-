import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { Header } from '@/components/shop/Header';
import { Footer } from '@/components/shop/Footer';
import { getTemplate } from '@/lib/templates';
import { getLang } from '@/lib/lang';
import { t, money, templateName } from '@/lib/i18n';
import { Demo } from './Demo';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const tpl = await getTemplate((await params).slug);
  return { title: tpl ? `${tpl.name_mn} / ${tpl.name_en}` : 'Хайрт' };
}

export default async function TemplatePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [tpl, lang] = await Promise.all([getTemplate(slug), getLang()]);
  if (!tpl || !tpl.active) notFound();
  const d = t(lang);
  const f = tpl.features;
  const included = [
    d.charsN(tpl.max_chars),
    d.momentsN(tpl.max_moments),
    ...(['photos', 'petals', 'place', 'song', 'password', 'countdown', 'voice', 'open_when', 'day_night', 'reply'] as const)
      .filter(k => (k === 'open_when' ? f.open_when > 0 : f[k]))
      .map(k => d.feature[k])
  ];
  return (
    <>
      <Header />
      <main className="mx-auto max-w-[1280px] px-6 pt-6 pb-16">
        <Link href="/" className="btn-text text-small">← {d.all}</Link>
        <h1 className="mt-2 text-display-lg font-medium tracking-[-0.44px]">{templateName(tpl, lang)}</h1>
        <p className="mt-1 text-small text-muted">{lang === 'en' ? tpl.tagline_en : tpl.tagline_mn}</p>
        <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_380px] items-start">
          <Demo tpl={tpl} lang={lang} />
          <aside className="card shadow-float p-6 lg:sticky lg:top-28">
            <p className="text-display-sm font-semibold">{money(tpl.price_mnt)}</p>
            <h2 className="mt-6 text-title font-semibold">{d.includes}</h2>
            <ul className="mt-2 divide-y divide-hairline-soft">
              {included.map(x => <li key={x} className="py-3 text-body">{x}</li>)}
            </ul>
            <Link href={`/create/new?t=${tpl.slug}`} className="btn-primary w-full mt-6">{d.startWriting}</Link>
            <p className="mt-3 text-caption text-muted text-center">{d.heroSub.split('. ').slice(-1)[0]}</p>
          </aside>
        </div>
      </main>
      <Footer lang={lang} />
    </>
  );
}
