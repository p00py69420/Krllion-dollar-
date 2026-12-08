'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Lang } from '@/lib/types';
import { t, money } from '@/lib/i18n';
import { shortDate } from '@/lib/product';
import { rememberOrder } from '@/lib/client';
import { useClientValue } from '@/lib/hooks';
import type { OrderPageData } from '@/lib/order-view';
import { downloadCard } from './card/draw';
import { Copy, Row } from './copy';
import { PaymentDialog } from './PaymentDialog';

export function OrderView({ data, secret, lang, autoPay = false }: { data: OrderPageData; secret: string; lang: Lang; autoPay?: boolean }) {
  const d = t(lang);
  const router = useRouter();
  const open = data.status === 'awaiting_payment' || data.status === 'payment_claimed';
  const [payOpen, setPayOpen] = useState(autoPay && data.status === 'awaiting_payment');
  // The link to save: this page without ?pay=1.
  const pageUrl = useClientValue(() => location.origin + location.pathname, '');

  useEffect(() => { rememberOrder(secret, data.code); }, [secret, data.code]);
  // Opened from checkout: drop ?pay=1 so a reload doesn't pop the dialog again.
  useEffect(() => { if (autoPay) history.replaceState(history.state, '', location.pathname); }, [autoPay]);

  // While the order is open, ask for its status every 15 s (only when the tab is visible). When it changes,
  // re-render the page from the server: the QR and card appear without a reload.
  useEffect(() => {
    if (!open) return;
    const check = async () => {
      if (document.visibilityState !== 'visible') return;
      try {
        const r = await fetch(`/api/orders/${secret}/status`, { cache: 'no-store' });
        const j = (await r.json()) as { ok: boolean; status?: string };
        if (j.ok && j.status !== data.status) router.refresh();
      } catch { /* offline: try again next tick */ }
    };
    const iv = setInterval(check, 15000);
    document.addEventListener('visibilitychange', check);
    return () => { clearInterval(iv); document.removeEventListener('visibilitychange', check); };
  }, [open, secret, data.status, router]);

  const onClaimed = () => { setPayOpen(false); router.refresh(); };
  const stage = data.status === 'paid' ? 2 : data.status === 'payment_claimed' ? 1 : 0;

  return (
    <div className="grid gap-6">
      <div>
        <p className="text-small text-muted">{d.payCode}</p>
        <div className="flex items-center gap-3"><h1 className="text-display-xl font-bold tracking-wider tabular-nums">{data.paymentCode}</h1><Copy value={data.paymentCode} label={d.copy} copied={d.copied} /></div>
        <p className="text-caption text-muted">{d.orderCode}: {data.code}</p>
        {data.templateName && <p className="text-small text-muted">{lang === 'en' ? data.templateName.en : data.templateName.mn}{data.recipient ? ` · ${data.recipient}` : ''}</p>}
      </div>

      {data.keepsake && (
        <section className="card p-4 text-small" aria-labelledby="ks">
          <h2 id="ks" className="text-title font-semibold">{d.ksStatusTitle}</h2>
          <p className="mt-1">{lang === 'en' ? data.keepsake.product.name_en : data.keepsake.product.name_mn}{data.keepsake.color ? ` · ${lang === 'en' ? data.keepsake.color.name_en : data.keepsake.color.name_mn}` : ''} · “{data.keepsake.names}”</p>
          <p className="text-muted">{data.keepsake.delivery.method === 'delivery' ? `${d.ksDeliver}: ${data.keepsake.delivery.district}, ${data.keepsake.delivery.khoroo}-р хороо, ${data.keepsake.delivery.address}` : d.ksPickup}</p>
          {data.status === 'paid' && data.keepsakeStatus && (
            <ol className="mt-3 grid grid-cols-4 gap-2" aria-label={d.ksStatusTitle}>
              {d.ksSteps.map((s, i) => { const cur = ['in_queue', 'printing', 'ready', 'delivered'].indexOf(data.keepsakeStatus!); return (
                <li key={s} aria-current={i === cur ? 'step' : undefined} className="grid gap-1">
                  <span className={`h-1.5 rounded-pill ${i <= cur ? 'bg-ink' : 'bg-hairline'}`} />
                  <span className={`text-caption ${i === cur ? 'font-semibold text-ink' : 'text-muted'}`}>{s}</span>
                </li>); })}
            </ol>
          )}
          <dl className="mt-3 grid grid-cols-[1fr_auto] gap-x-4 gap-y-1">
            {data.letterMnt > 0 && <><dt>{d.ksLetter}</dt><dd className="text-right">{money(data.letterMnt)}</dd></>}
            <dt>{data.letterMnt > 0 ? d.ksItem : d.productName}</dt><dd className="text-right">{money(data.keepsakeMnt)}</dd>
            <dt>{d.ksShip}</dt><dd className="text-right">{money(data.deliveryMnt)}</dd>
          </dl>
          {data.readyOn && data.keepsakeStatus !== 'delivered' && data.status !== 'rejected' && data.status !== 'expired' && <p className="mt-2 font-semibold">{d.readyAround(shortDate(data.readyOn))}</p>}
        </section>
      )}

      {(open || data.status === 'paid') && (
        <ol className="grid grid-cols-3 gap-2" aria-label={d.orderCode}>
          {d.steps3.map((s, i) => (
            <li key={s} aria-current={i === stage ? 'step' : undefined} className="grid gap-1">
              <span className={`h-1.5 rounded-pill ${i <= stage ? 'bg-ink' : 'bg-hairline'}`} />
              <span className={`text-caption ${i === stage ? 'font-semibold text-ink' : 'text-muted'}`}>{s}</span>
            </li>
          ))}
        </ol>
      )}

      {open && (
        <div className="rounded-btn bg-surface-soft p-4 text-small">
          <p className="font-semibold">{d.saveWarn(data.paymentCode)}</p>
          <p className="mt-1 text-muted">{d.findLater}</p>
          <div className="mt-2"><Copy value={pageUrl} label={d.copyPageLink} copied={d.copied} /></div>
        </div>
      )}

      {data.status === 'awaiting_payment' && (
        <section className="card p-5" aria-labelledby="bank">
          <h2 id="bank" className="text-display-sm font-semibold">{d.bankTitle}</h2>
          <p className="mt-2 text-title font-semibold">{money(data.amount)} · {data.paymentCode}</p>
          <p className="mt-1 text-small text-muted">{d.writeCode(data.paymentCode)}</p>
          <button type="button" className="btn-primary mt-4 w-full" onClick={() => setPayOpen(true)}>{d.payOpen}</button>
        </section>
      )}
      {(data.status === 'awaiting_payment' || data.status === 'payment_claimed') && (
        <PaymentDialog data={data} secret={secret} lang={lang} pageUrl={pageUrl} open={payOpen} onClose={() => setPayOpen(false)} onClaimed={onClaimed} />
      )}

      {data.status === 'payment_claimed' && (
        <section className="card p-5" role="status">
          <h2 className="text-display-sm font-semibold">{d.steps3[1]}</h2>
          <p className="mt-2 text-body">{d.checking}</p>
          <p className="mt-2 text-small text-muted">{money(data.amount)} · {data.paymentCode}</p>
        </section>
      )}

      {data.status === 'paid' && (
        <section className="card p-5" aria-labelledby="ready">
          <h2 id="ready" className="text-display-lg font-bold">{d.readyCelebrate}</h2>
          <p className="text-title font-semibold">{d.readyTitle}</p>
          {data.link && data.qr ? (
            <>
              <p className="mt-1 text-body text-muted">{d.readyBody}</p>
              {/* eslint-disable-next-line @next/next/no-img-element -- private or generated image: must not go through the shared image optimizer cache */}
              <img src={data.qr} alt="QR" className="mt-4 mx-auto w-[240px] h-[240px] rounded-btn border border-hairline" />
              <div className="mt-4"><Row k={d.letterLink} v={data.link} copy={d.copyLink} copied={d.copied} /></div>
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                <button type="button" className="btn-primary" onClick={() => downloadCard({ qr: data.qr!, recipient: data.recipient, line: data.letterLang === 'en' ? t('en').cardLine : t('mn').cardLine, code: data.code })}>{d.downloadCard}</button>
                <Link href={`/o/${secret}/card`} className="btn-secondary">{d.printCard}</Link>
                <a href={data.link} target="_blank" rel="noopener noreferrer" className="btn-secondary">{d.openLetter}</a>
              </div>
              {data.reply && <div className="mt-6 rounded-btn bg-surface-soft p-4"><p className="text-caption text-muted">{data.recipient}</p><p className="mt-1 text-body whitespace-pre-wrap">{data.reply}</p></div>}
            </>
          ) : <p className="mt-2 text-body" role="alert">{d.linkOff} ({data.code})</p>}
        </section>
      )}

      {data.status === 'rejected' && (
        <section className="card p-5" role="alert">
          <h2 className="text-display-sm font-semibold">{d.rejectedTitle}</h2>
          {data.rejectReason && <p className="mt-2 text-body"><b>{d.reason}:</b> {data.rejectReason}</p>}
          <p className="mt-2 text-body text-muted">{d.rejectedBody}</p>
          <Link href={`/create/${data.draftId}`} className="btn-primary mt-4">{d.newOrder}</Link>
        </section>
      )}
      {data.status === 'expired' && (
        <section className="card p-5" role="alert">
          <h2 className="text-display-sm font-semibold">{d.orderStatus.expired}</h2>
          <p className="mt-2 text-body text-muted">{d.expiredBody}</p>
          <Link href={`/create/${data.draftId}`} className="btn-primary mt-4">{d.newOrder}</Link>
        </section>
      )}
    </div>
  );
}
