import type { Metadata } from 'next';
import Link from 'next/link';
import { Header } from '@/components/shop/Header';
import { Footer } from '@/components/shop/Footer';
import { getLang } from '@/lib/lang';
import { t } from '@/lib/i18n';
import { orderPage } from '@/lib/order-view';
import { OrderView } from './OrderView';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: { absolute: 'Хайрт' }, robots: { index: false, follow: false }, referrer: 'no-referrer' };

export default async function OrderPage({ params, searchParams }: { params: Promise<{ secret: string }>; searchParams: Promise<{ pay?: string }> }) {
  const [{ secret }, { pay }, lang] = await Promise.all([params, searchParams, getLang()]);
  const data = await orderPage(secret);
  const d = t(lang);
  return (
    <>
      <Header />
      <main className="mx-auto max-w-[640px] px-4 sm:px-6 py-8">
        {data ? <OrderView data={data} secret={secret} lang={lang} autoPay={pay === '1'} /> : (
          <div>
            <h1 className="text-display-lg font-semibold">{d.notFound}</h1>
            <p className="mt-2 text-body text-muted">{d.findSub}</p>
            <Link href="/find" className="btn-primary mt-6">{d.findOrder}</Link>
          </div>
        )}
      </main>
      <Footer lang={lang} code={data?.code} />
    </>
  );
}
