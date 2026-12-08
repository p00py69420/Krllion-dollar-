'use client';
import { useEffect, useState } from 'react';
import { money } from '@/lib/i18n';
import { api } from '@/lib/client';
import { parseJson } from '@/lib/hooks';
import { shortDate } from '@/lib/product';
import type { Delivery } from '@/lib/keepsake-shared';
import { DeliveryFields, deliveryValid } from '@/components/keepsake/KeepsakeStep';
import type { CheckoutProps } from './editor-types';

const readMe = () => { try { return localStorage.getItem('hairt:me'); } catch { return null; } };

/** "Get my letter": what they're buying, delivery (keepsake only), name, phone, optional email → the payment popup.
    The price shown comes from admin settings and the server uses the same one; options without a price aren't offered. */
export function Checkout({ d, id, editKey, lang, c, data, flush, onDone }: CheckoutProps) {
  const { offer } = data;
  const kind = c.kind === 'digital' && offer.digitalPrice != null ? 'digital' : 'keepsake';
  const price = kind === 'digital' ? offer.digitalPrice : offer.keepsakePrice;
  // Only ever rendered in the browser (after the draft loads), so reading storage in the initialiser is safe.
  const [me] = useState(() => parseJson<{ name?: string; phone?: string }>(readMe(), {}));
  const [name, setName] = useState(me.name ?? '');
  const [phone, setPhone] = useState(me.phone ?? '');
  const [email, setEmail] = useState('');
  const [delivery, setDelivery] = useState<Delivery>({ method: 'pickup' });
  const [busy, setBusy] = useState(false);
  const [errs, setErrs] = useState<string[]>([]);
  const phoneOk = /^[0-9]{8}$/.test(phone);
  useEffect(() => { try { localStorage.setItem('hairt:me', JSON.stringify({ name, phone })); } catch { /* ignore */ } }, [name, phone]);

  if (price == null) return <div className="card p-5"><p className="text-body">{d.soonNoPrice}</p></div>;
  const deliveryMnt = kind === 'keepsake' && delivery.method === 'delivery' ? offer.deliveryPrice : 0;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const local = [
      ...(!name.trim() ? [d.nameNeeded] : []), ...(!phoneOk ? [d.phoneBad] : []),
      ...(kind === 'keepsake' && !c.keepsake ? [d.ksNeedDesign] : []),
      ...(kind === 'keepsake' && !deliveryValid(delivery) ? [d.ksDeliveryBad] : [])
    ];
    if (local.length) { setErrs(local); return; }
    setBusy(true); setErrs([]);
    if (!(await flush())) { setBusy(false); setErrs([d.saveFailed]); return; }
    const r = await api<{ secret: string; code: string; problems?: string[] }>(`/api/drafts/${id}/order`, { method: 'POST', editKey, json: { name, phone, email, lang, kind, ...(kind === 'keepsake' ? { delivery } : {}) } });
    setBusy(false);
    if (r.ok) return onDone(r.data.secret, r.data.code);
    const e2 = r.data.error;
    setErrs(e2 === 'content' ? r.data.problems ?? [] : e2 === 'open' ? [d.openOrder(String((r.data as { code?: string }).code))] : e2 === 'phone' ? [d.phoneBad] : e2 === 'phone_busy' ? [d.phoneBusy]
      : e2 === 'keepsake_names' ? [d.ksNamesBad] : e2 === 'keepsake_delivery' ? [d.ksDeliveryBad] : e2 === 'keepsake_product' ? [d.ksNeedDesign]
      : e2 === 'not_for_sale' ? [d.soonNoPrice] : e2 === 'rate' ? [d.tooMany] : r.status === 0 ? [d.network] : [d.errBody]);
  };

  return (
    <form onSubmit={submit} className="card p-5 grid gap-5" noValidate>
      <div>
        <h2 className="text-display-sm font-semibold">{d.getLetter}</h2>
        <p className="mt-1 text-small text-muted">{d.getLetterSub}</p>
      </div>
      {offer.banner && kind === 'keepsake' && <p className="rounded-btn border-2 border-accent bg-accent/10 p-3 text-small font-semibold" role="note">🎄 {lang === 'en' ? offer.banner.en : offer.banner.mn}</p>}

      {kind === 'keepsake' && <DeliveryFields lang={lang} value={delivery} onChange={setDelivery} deliveryPrice={offer.deliveryPrice} />}

      <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 text-small">
        <dt>{kind === 'digital' ? d.kindDigital : d.productName}{kind === 'keepsake' && c.keepsake?.names ? ` · ${c.keepsake.names}` : ''}</dt><dd className="text-right">{money(price)}</dd>
        {kind === 'keepsake' && <><dt>{d.ksShip}: {delivery.method === 'delivery' ? d.ksDeliver : d.ksPickup}</dt><dd className="text-right">{deliveryMnt ? money(deliveryMnt) : d.ksFree}</dd></>}
        <dt className="font-semibold border-t border-hairline pt-1">{d.ksTotal}</dt><dd className="text-right font-semibold border-t border-hairline pt-1">{money(price + deliveryMnt)}</dd>
      </dl>
      {kind === 'keepsake' && offer.readyOn && <p className="text-small font-semibold">{d.readyAround(shortDate(offer.readyOn))}</p>}

      <div><label className="label" htmlFor="nm">{d.yourName}</label><input id="nm" className="field" autoComplete="name" value={name} maxLength={80} onChange={e => setName(e.target.value)} /></div>
      <div>
        <label className="label" htmlFor="ph">{d.phone}</label>
        <input id="ph" className="field" inputMode="numeric" autoComplete="tel-national" value={phone} onChange={e => setPhone(e.target.value.replace(/\D/g, '').slice(0, 8))} aria-invalid={phone.length > 0 && !phoneOk} aria-describedby="phh" />
        <p id="phh" className={`mt-1 text-caption ${phone.length === 8 || !phone ? 'text-muted' : 'text-error'}`}>{d.phoneHint}</p>
      </div>
      <div><label className="label" htmlFor="em">{d.emailOpt}</label><input id="em" className="field" type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} /><p className="mt-1 text-caption text-muted">{d.emailHint}</p></div>
      {errs.length > 0 && <div role="alert" className="text-small text-error"><p className="font-semibold">{d.fixFirst}</p><ul className="list-disc pl-5">{errs.map(x => <li key={x}>{x}</li>)}</ul></div>}
      <button type="submit" className="btn-primary" disabled={busy}>{busy ? d.sending : d.toPayment}</button>
    </form>
  );
}
