'use client';
import { useEffect, useRef, useState } from 'react';
import type { Lang } from '@/lib/types';
import { t, money } from '@/lib/i18n';
import { api, uploadSigned } from '@/lib/client';
import { resizePhoto } from '@/lib/media';
import type { OrderPageData } from '@/lib/order-view';
import { Copy, Row } from './copy';

type Props = { data: OrderPageData; secret: string; lang: Lang; pageUrl: string; open: boolean; onClose: () => void; onClaimed: () => void };

/** Everything needed to pay, in one modal: bank details with copy buttons, the 6-digit code, "save this page",
    "I've transferred" with an optional screenshot, and the Messenger link. */
export function PaymentDialog({ data, secret, lang, pageUrl, open, onClose, onClaimed }: Props) {
  const d = t(lang);
  const ref = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [shot, setShot] = useState<File | null>(null);
  const code = data.paymentCode;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);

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
    if (r.ok) onClaimed(); else setErr(r.status === 0 ? d.network : r.status === 429 ? d.tooMany : d.claimFailed);
  };

  return (
    <dialog ref={ref} onClose={onClose} aria-labelledby="pay-title"
      className="m-auto w-[min(100%-1rem,560px)] max-h-[calc(100dvh-1rem)] overflow-y-auto rounded-card bg-canvas p-0 text-ink shadow-2xl backdrop:bg-black/60">
      <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-hairline bg-canvas px-5 py-3">
        <h2 id="pay-title" className="text-title font-semibold">{d.payTitle}</h2>
        <button type="button" className="btn-text h-10" onClick={onClose}>{d.close}</button>
      </div>

      <div className="grid gap-5 p-5">
        {data.bank ? (
          <>
            <div>
              <Row k={d.bankAmount} v={money(data.amount)} copyValue={String(data.amount)} copy={d.copy} copied={d.copied} big />
              <Row k={d.payCode} v={code} copy={d.copy} copied={d.copied} big />
              <Row k={d.bankName} v={data.bank.name} copy={d.copy} copied={d.copied} />
              <Row k={d.bankAccount} v={data.bank.account} copy={d.copy} copied={d.copied} />
              <Row k={d.bankHolder} v={data.bank.holder} copy={d.copy} copied={d.copied} />
            </div>

            <div className="rounded-btn border-2 border-ink p-4">
              <p className="text-title font-semibold" lang="mn">{t('mn').writeCode(code)}</p>
              <p className="mt-1 text-body" lang="en">{d.payInstructionEn(code)}</p>
              <p className="mt-2 text-small text-muted">{d.exactAmount}</p>
            </div>

            <div className="rounded-btn border-2 border-accent bg-accent/10 p-4" role="note">
              <p className="text-title font-bold">⚠️ {d.saveWarn(code)}</p>
              <div className="mt-3"><Copy value={pageUrl} label={d.copyPageLink} copied={d.copied} /></div>
              <p className="mt-3 text-small">{d.findLater}</p>
            </div>

            <div className="grid gap-3">
              <label className="label mb-0" htmlFor="shot">{d.screenshot}</label>
              <input id="shot" type="file" accept="image/*" className="text-small" onChange={e => setShot(e.target.files?.[0] ?? null)} />
              <button type="button" className="btn-primary h-14 text-title" disabled={busy || data.status !== 'awaiting_payment'} onClick={claim}>
                {busy ? d.sending : data.status === 'payment_claimed' ? d.steps3[1] : `${d.transferred}${lang === 'en' ? '' : ' / I’ve transferred'}`}
              </button>
              {err && <p className="text-small text-error" role="alert">{err} ({code})</p>}
              <p className="text-caption text-muted">{d.validUntil(new Date(data.expiresAt).toLocaleString(lang === 'en' ? 'en-GB' : 'mn-MN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Ulaanbaatar' }))}</p>
            </div>

            {data.messenger && (
              <div className="rounded-btn bg-surface-soft p-4">
                <p className="text-small">{d.messengerHint}</p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <a href={data.messenger} target="_blank" rel="noopener noreferrer" className="btn-secondary h-11">{d.messengerNotify}</a>
                  <Copy value={code} label={`${d.copy} ${code}`} copied={d.copied} />
                </div>
              </div>
            )}
          </>
        ) : <p className="text-body" role="alert">{d.bankMissing} ({code})</p>}
      </div>
    </dialog>
  );
}
