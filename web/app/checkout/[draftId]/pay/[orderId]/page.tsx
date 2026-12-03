import { notFound, redirect } from 'next/navigation';
import { Header } from '@/components/shop/Header';
import { getUser } from '@/lib/supabase/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { fulfilOrder } from '@/lib/payments';
import { MOCK_CONFIRMED, mockAllowed } from '@/lib/payments/mock';
import { getLang } from '@/lib/lang';
import { t, money } from '@/lib/i18n';

export const metadata = { title: 'Төлбөр / Payment', robots: { index: false } };
export const dynamic = 'force-dynamic';

type Order = { id: string; letter_id: string; amount_mnt: number; provider: 'mock' | 'qpay'; status: string; provider_data: { qrImage?: string; links?: { name: string; logo?: string; link: string }[] } };

async function loadOrder(orderId: string) {
  const { supabase, user } = await getUser();
  if (!user) redirect('/login?next=/letters');
  const { data } = await supabase.from('orders').select('id, letter_id, amount_mnt, provider, status, provider_data').eq('id', orderId).maybeSingle();
  return data as Order | null;
}

export default async function Pay({ params, searchParams }: { params: Promise<{ draftId: string; orderId: string }>; searchParams: Promise<{ check?: string }> }) {
  const { draftId, orderId } = await params;
  const order = await loadOrder(orderId);
  if (!order || order.letter_id !== draftId) notFound();
  if (order.status === 'paid') redirect(`/letters/${order.letter_id}/done`);
  const lang = await getLang();
  const d = t(lang);
  const checked = (await searchParams).check === '1';

  async function payTest() {
    'use server';
    const o = await loadOrder(orderId); // RLS: only the order's sender gets a row
    if (!o || o.provider !== 'mock' || o.status !== 'pending' || !mockAllowed()) redirect(`/checkout/${draftId}`);
    await supabaseAdmin().from('orders').update({ provider_ref: MOCK_CONFIRMED }).eq('id', orderId).eq('status', 'pending');
    const r = await fulfilOrder(orderId);
    redirect(r.paid ? `/letters/${o.letter_id}/done` : `/checkout/${draftId}/pay/${orderId}?check=1`);
  }
  async function check() {
    'use server';
    const o = await loadOrder(orderId);
    if (!o) redirect('/letters');
    const r = await fulfilOrder(orderId);
    redirect(r.paid ? `/letters/${o.letter_id}/done` : `/checkout/${draftId}/pay/${orderId}?check=1`);
  }

  return (
    <>
      <Header />
      <main className="mx-auto max-w-[480px] px-6 py-10">
        <h1 className="text-display-xl font-bold">{d.checkoutTitle}</h1>
        <p className="mt-1 text-display-sm font-semibold">{money(order.amount_mnt)}</p>
        {order.provider === 'mock' ? (
          <div className="card mt-6 p-6">
            <p className="text-title font-semibold">{d.testPayment}</p>
            <p className="mt-1 text-small text-muted">{d.testPaymentBody}</p>
            <form action={payTest} className="mt-6"><button type="submit" className="btn-primary w-full">{d.payTest}</button></form>
          </div>
        ) : (
          <div className="card mt-6 p-6">
            <p className="text-small">{d.qpayScan}</p>
            {order.provider_data.qrImage && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={`data:image/png;base64,${order.provider_data.qrImage}`} alt="QPay QR" className="mx-auto mt-4 w-64 max-w-full" />
            )}
            {!!order.provider_data.links?.length && (
              <ul className="mt-4 grid grid-cols-3 gap-3 sm:hidden">
                {order.provider_data.links.map(l => (
                  <li key={l.name}><a href={l.link} className="flex min-h-11 flex-col items-center gap-1 text-caption text-center">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {l.logo && <img src={l.logo} alt="" className="h-10 w-10 rounded-btn" />}{l.name}</a></li>
                ))}
              </ul>
            )}
            {checked && <p className="mt-4 text-small text-error" role="status">{d.notPaidYet}</p>}
            <form action={check} className="mt-6"><button type="submit" className="btn-primary w-full">{d.checkPayment}</button></form>
          </div>
        )}
      </main>
    </>
  );
}
