import type { Metadata } from 'next';
import { Header } from '@/components/shop/Header';
import { Footer } from '@/components/shop/Footer';
import { getLang } from '@/lib/lang';
import { t } from '@/lib/i18n';
import { FindForm } from './FindForm';

export const metadata: Metadata = { title: 'Find my order', robots: { index: false, follow: false } };

export default async function FindPage() {
  const lang = await getLang();
  const d = t(lang);
  return (
    <>
      <Header />
      <main className="mx-auto max-w-[480px] px-6 py-10">
        <h1 className="text-display-lg font-semibold">{d.findTitle}</h1>
        <p className="mt-2 text-body text-muted">{d.findSub}</p>
        <FindForm lang={lang} />
      </main>
      <Footer lang={lang} />
    </>
  );
}
