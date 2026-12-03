import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { Header } from '@/components/shop/Header';
import { getUser } from '@/lib/supabase/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { claimBankPayment, expireStaleOrders, fulfilOrder } from '@/lib/payments';
import { MOCK_CONFIRMED, mockAllowed } from '@/lib/payments/mock';
import { bankDetails, messengerUrl } from '@/lib/payments/bank';
import { getLang } from '@/lib/lang';
import { t, money } from '@/lib/i18n';
import { ClaimForm, CopyRow, Messenger } from './BankPay';

export const metadata = { title: 'Төлбөр / Payment', robots: { index: false } };
export const dynamic = 'force-dynamic';

type Order = {
  id: string; letter_id: string; amount_mnt: number; provider: 'mock' | 'qpay' | 'bank'; status: string; code: string | null;
  reject_reason: string | null; expires_at: string | null; provider_data: { qrImage?: string; links?: { name: string; logo?: string; link: string }[] };
};

async function loadOrder(orderId: string) {
  const { supabase, user } = await getUser();
  if (!user) redirect('/login?next=/letters');
  // RLS: a sender only ever gets their own order.
  const { data } = await supabase.from('orders').select('id, letter_id, amount_mnt, provider, status, code, reject_reason, expires_at, provider_data').eq('id', orderId).eq('sender_id', user.id).maybeSingle();
  return { order: data as Order | null, user };
}

export default async function Pay({ params, searchParams }: { params: Promise<{ draftId: string; orderId: string }>; searchParams: Promise<{ check?: string }> }) {
  const { draftId, orderId } = await params;
  await expireStaleOrders();
  const { order, user } = await loadOrder(orderId);
  if (!order || order.letter_id !== draftId) notFound();
  if (order.status === 'paid') redirect(`/letters/${order.letter_id}/done`);
  const lang = await getLang();
  const d = t(lang);
  const checked = (await searchParams).check === '1';

  async function payTest() {
    'use server';
    const { order: o } = await loadOrder(orderId);
    if (!o || o.provider !== 'mock' || o.status !== 'pending' || !mockAllowed()) redirect(`/checkout/${draftId}`);
    await supabaseAdmin().from('orders').update({ provider_ref: MOCK_CONFIRMED }).eq('id', orderId).eq('status', 'pending');
    const r = await fulfilOrder(orderId);
    redirect(r.paid ? `/letters/${o.letter_id}/done` : `/checkout/${draftId}/pay/${orderId}?check=1`);
  }
  async function check() {
    'use server';
    const { order: o } = await loadOrder(orderId);
    if (!o) redirect('/letters');
    const r = await fulfilOrder(orderId);
    redirect(r.paid ? `/letters/${o.letter_id}/done` : `/checkout/${draftId}/pay/${orderId}?check=1`);
  }
  async function claim(path: string | null) {
    'use server';
    const { user: u } = await getUser();
    if (!u) return false;
    return claimBankPayment(orderId, u.id, path);
  }

  const bank = bankDetails();
  const msgr = messengerUrl();
  const fmtDate = (s: string) => new Date(s).toLocaleString(lang === 'en' ? 'en-GB' : 'mn-MN', { timeZone: 'Asia/Ulaanbaatar', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' });

  return (
    <>
      <Header />
      <main className="mx-auto max-w-[520px] px-6 py-10">
        <h1 className="text-display-xl font-bold">{order.provider === 'bank' ? d.bankTitle : d.checkoutTitle}</h1>

        {order.provider === 'bank' ? (
          <>
            <p className="mt-1 text-small text-muted">{d.orderStatus[order.status] ?? order.status}</p>

            {order.status === 'awaiting_payment' && (
              <div className="card mt-6 p-6">
                {bank ? (
                  <>
                    <CopyRow label={d.bankName} value={bank.name} lang={lang} />
                    <CopyRow label={d.bankAccount} value={bank.account} lang={lang} />
                    <CopyRow label={d.bankHolder} value={bank.holder} lang={lang} />
                    <CopyRow label={d.bankAmount} value={String(order.amount_mnt)} display={money(order.amount_mnt)} lang={lang} big />
                    <CopyRow label={d.orderCode} value={order.code!} lang={lang} big />
                    <p className="mt-4 rounded-btn bg-surface-soft p-3 text-body font-semibold">{d.writeCode(order.code!)}</p>
                    <p className="mt-2 text-small text-muted">{d.exactAmount}</p>
                    {order.expires_at && <p className="mt-1 text-small text-muted">{d.validUntil(fmtDate(order.expires_at))}</p>}
                    <ClaimForm lang={lang} userId={user.id} orderId={order.id} claim={claim} />
                  </>
                ) : <p className="text-body">{d.bankMissing}</p>}
              </div>
            )}

            {order.status === 'payment_claimed' && (
              <div className="card mt-6 p-6"><p className="text-body font-medium">{d.checking}</p>
                <p className="mt-3 text-small text-muted">{d.orderCode}: <b className="text-ink">{order.code}</b>, {money(order.amount_mnt)}</p></div>
            )}

            {order.status === 'rejected' && (
              <div className="card mt-6 p-6">
                <p className="text-title font-semibold">{d.rejectedTitle}</p>
                {order.reject_reason && <p className="mt-2 text-body"><span className="text-muted">{d.reason}:</span> {order.reject_reason}</p>}
                <Link href={`/checkout/${draftId}`} className="btn-primary mt-4 w-full">{d.tryAgain}</Link>
              </div>
            )}

            {order.status === 'expired' && (
              <div className="card mt-6 p-6">
                <p className="text-body">{d.expiredBody}</p>
                <Link href={`/checkout/${draftId}`} className="btn-primary mt-4 w-full">{d.tryAgain}</Link>
              </div>
            )}

            {order.code && <Messenger url={msgr} code={order.code} lang={lang} />}
          </>
        ) : order.provider === 'mock' ? (
          <div className="card mt-6 p-6">
            <p className="text-display-sm font-semibold">{money(order.amount_mnt)}</p>
            <p className="mt-3 text-title font-semibold">{d.testPayment}</p>
            <p className="mt-1 text-small text-muted">{d.testPaymentBody}</p>
            <form action={payTest} className="mt-6"><button type="submit" className="btn-primary w-full">{d.payTest}</button></form>
          </div>
        ) : (
          <div className="card mt-6 p-6">
            <p className="text-display-sm font-semibold">{money(order.amount_mnt)}</p>
            <p className="mt-3 text-small">{d.qpayScan}</p>
            {order.provider_data.qrImage && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={`data:image/png;base64,${order.provider_data.qrImage}`} alt="QPay QR" className="mx-auto mt-4 w-64 max-w-full" />
            )}
            {!!order.provider_data.links?.length && (
              <ul className="mt-4 grid grid-cols-3 gap-3 sm:hidden">
                {order.provider_data.links.map(l => (
                  <li key={l.name}><a href={l.link} className="flex min-h-11 flex-col items-center gap-1 text-center text-caption">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {l.logo && <img src={l.logo} alt="" className="h-10 w-10 rounded-btn" />}{l.name}</a></li>
                ))}
              </ul>
            )}
            {checked && <p className="mt-4 text-small text-error" role="status">{d.notPaidYet}</p>}
            <form action={check} className="mt-6"><button type="submit" className="btn-primary w-full">{d.checkPayment}</button></form>
          </div>
        )}
        <Link href="/letters" className="btn-text mt-6">{d.myLetters}</Link>
      </main>
    </>
  );
}
