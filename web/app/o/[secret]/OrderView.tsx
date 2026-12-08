'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Lang } from '@/lib/types';
import { t, money } from '@/lib/i18n';
import { api, copyText, rememberOrder, uploadSigned } from '@/lib/client';
import { resizePhoto } from '@/lib/media';
import type { OrderPageData } from '@/lib/order-view';
import { downloadCard } from './card/draw';

function Copy({ value, label, copied }: { value: string; label: string; copied: string }) {
  const [ok, setOk] = useState(false);
  return (
    <button type="button" className="h-10 shrink-0 px-4 rounded-btn border border-ink text-small font-semibold" aria-label={`${label}: ${value}`}
      onClick={async () => { if (await copyText(value)) { setOk(true); setTimeout(() => setOk(false), 1600); } }}>{ok ? copied : label}</button>
  );
}
function Row({ k, v, copy, copied, big }: { k: string; v: string; copy: string; copied: string; big?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3 py-3 border-b border-hairline-soft last:border-0">
      <div className="min-w-0"><p className="text-caption text-muted">{k}</p><p className={`${big ? 'text-display-sm' : 'text-title'} font-semibold break-all`}>{v}</p></div>
      <Copy value={v} label={copy} copied={copied} />
    </div>
  );
}

export function OrderView({ data, secret, lang }: { data: OrderPageData; secret: string; lang: Lang }) {
  const d = t(lang);
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [shot, setShot] = useState<File | null>(null);
  const open = data.status === 'awaiting_payment' || data.status === 'payment_claimed';

  useEffect(() => { rememberOrder(secret, data.code); }, [secret, data.code]);
  // Waiting for payment or the check: refresh every 15 seconds.
  useEffect(() => {
    if (!open) return;
    const iv = setInterval(() => { if (document.visibilityState === 'visible') router.refresh(); }, 15000);
    return () => clearInterval(iv);
  }, [open, router]);

  const stage = data.status === 'paid' ? 2 : data.status === 'payment_claimed' ? 1 : 0;
  const claim = async () => {
    setBusy(true); setErr('');
    let screenshotPath: string | null = null;
    if (shot) {
      const blob = await resizePhoto(shot, 1800, 0.85).catch(() => null);
      const u = blob ? await api<{ path: string; signedUrl: string }>(`/api/orders/${secret}/upload`, { method: 'POST', json: { ext: 'jpg' } }) : null;
      if (blob && u?.ok && (await uploadSigned(u.data.signedUrl, blob))) screenshotPath = u.data.path;
    }
    const r = await api(`/api/orders/${secret}/claim`, { method: 'POST', json: { screenshotPath } });
    setBusy(false);
    if (r.ok) router.refresh(); else setErr(r.status === 0 ? d.network : d.claimFailed);
  };
  const pageUrl = typeof window !== 'undefined' ? location.href : '';

  return (
    <div className="grid gap-6">
      <div>
        <p className="text-small text-muted">{d.orderCode}</p>
        <div className="flex items-center gap-3"><h1 className="text-display-xl font-bold tracking-wide">{data.code}</h1><Copy value={data.code} label={d.copy} copied={d.copied} /></div>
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
            <dt>{d.ksLetter}</dt><dd className="text-right">{money(data.letterMnt)}</dd>
            <dt>{d.ksItem}</dt><dd className="text-right">{money(data.keepsakeMnt)}</dd>
            <dt>{d.ksShip}</dt><dd className="text-right">{money(data.deliveryMnt)}</dd>
          </dl>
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
          <p className="font-semibold">{d.savePage}</p>
          <div className="mt-2"><Copy value={pageUrl} label={d.copyPageLink} copied={d.copied} /></div>
        </div>
      )}

      {data.status === 'awaiting_payment' && (
        <section className="card p-5" aria-labelledby="bank">
          <h2 id="bank" className="text-display-sm font-semibold">{d.bankTitle}</h2>
          {data.bank ? (
            <>
              <div className="mt-3">
                <Row k={d.bankAmount} v={money(data.amount)} copy={d.copy} copied={d.copied} big />
                <Row k={d.bankRef} v={data.code} copy={d.copy} copied={d.copied} big />
                <Row k={d.bankName} v={data.bank.name} copy={d.copy} copied={d.copied} />
                <Row k={d.bankAccount} v={data.bank.account} copy={d.copy} copied={d.copied} />
                <Row k={d.bankHolder} v={data.bank.holder} copy={d.copy} copied={d.copied} />
              </div>
              <p className="mt-4 rounded-btn border-2 border-ink p-3 text-body font-semibold">{d.writeCode(data.code)}</p>
              <p className="mt-2 text-small text-muted">{d.exactAmount}</p>
              <p className="mt-1 text-small text-muted">{d.validUntil(new Date(data.expiresAt).toLocaleString(lang === 'en' ? 'en-GB' : 'mn-MN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Ulaanbaatar' }))}</p>
              <div className="mt-5 grid gap-3">
                <label className="label mb-0" htmlFor="shot">{d.screenshot}</label>
                <input id="shot" type="file" accept="image/*" className="text-small" onChange={e => setShot(e.target.files?.[0] ?? null)} />
                <button type="button" className="btn-primary" disabled={busy} onClick={claim}>{busy ? d.sending : d.iPaid}</button>
                {err && <p className="text-small text-error" role="alert">{err} ({data.code})</p>}
              </div>
            </>
          ) : <p className="mt-2 text-body" role="alert">{d.bankMissing} ({data.code})</p>}
        </section>
      )}

      {data.status === 'payment_claimed' && (
        <section className="card p-5" role="status">
          <h2 className="text-display-sm font-semibold">{d.steps3[1]}</h2>
          <p className="mt-2 text-body">{d.checking}</p>
          <p className="mt-2 text-small text-muted">{money(data.amount)} · {data.code}</p>
        </section>
      )}

      {data.status === 'paid' && (
        <section className="card p-5" aria-labelledby="ready">
          <h2 id="ready" className="text-display-sm font-semibold">{d.readyTitle}</h2>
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
