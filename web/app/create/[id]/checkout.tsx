'use client';
import { useEffect, useState } from 'react';
import { t, money, templateName } from '@/lib/i18n';
import { api } from '@/lib/client';
import { parseJson } from '@/lib/hooks';
import { KeepsakeStep, type KeepsakePick } from '@/components/keepsake/KeepsakeStep';
import { defaultNames } from '@/lib/keepsake-shared';
import type { CheckoutProps } from './editor-types';

const readMe = () => { try { return localStorage.getItem('hairt:me'); } catch { return null; } };


/** After the preview: the optional 3D keepsake step, then "Get my letter". */
export function Checkout(props: CheckoutProps & { names: string }) {
  const [stage, setStage] = useState<'keepsake' | 'order'>('keepsake');
  const [pick, setPick] = useState<KeepsakePick | null>(null);
  return stage === 'keepsake'
    ? <div className="card p-5"><KeepsakeStep id={props.id} editKey={props.editKey} lang={props.lang} defaultNames={props.names} initial={pick} onDone={p => { setPick(p); setStage('order'); }} /></div>
    : <OrderStep {...props} keepsake={pick} onBack={() => setStage('keepsake')} />;
}

/** "Get my letter": name, phone (8 digits), optional email → the private order page. */
export function OrderStep({ d, id, editKey, lang, tpl, flush, onDone, keepsake, onBack }: CheckoutProps & { keepsake: KeepsakePick | null; onBack: () => void }) {
  // Only ever rendered in the browser (after the draft loads), so reading storage in the initialiser is safe.
  const [me] = useState(() => parseJson<{ name?: string; phone?: string }>(readMe(), {}));
  const [name, setName] = useState(me.name ?? '');
  const [phone, setPhone] = useState(me.phone ?? '');
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [errs, setErrs] = useState<string[]>([]);
  const phoneOk = /^[0-9]{8}$/.test(phone);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const local = [...(!name.trim() ? [d.nameNeeded] : []), ...(!phoneOk ? [d.phoneBad] : [])];
    if (local.length) { setErrs(local); return; }
    setBusy(true); setErrs([]);
    if (!(await flush())) { setBusy(false); setErrs([d.saveFailed]); return; }
    const r = await api<{ secret: string; code: string; problems?: string[] }>(`/api/drafts/${id}/order`, { method: 'POST', editKey, json: { name, phone, email, lang, keepsake: keepsake?.choice ?? null } });
    setBusy(false);
    if (r.ok) return onDone(r.data.secret, r.data.code);
    const e2 = r.data.error;
    setErrs(e2 === 'content' ? r.data.problems ?? [] : e2 === 'open' ? [d.openOrder(String((r.data as { code?: string }).code))] : e2 === 'phone' ? [d.phoneBad] : e2 === 'phone_busy' ? [d.phoneBusy] : e2 === 'keepsake_names' ? [d.ksNamesBad] : e2 === 'keepsake_delivery' ? [d.ksDeliveryBad] : e2 === 'rate' ? [d.tooMany] : r.status === 0 ? [d.network] : [d.errBody]);
  };
  useEffect(() => { try { localStorage.setItem('hairt:me', JSON.stringify({ name, phone })); } catch { /* ignore */ } }, [name, phone]);
  return (
    <form onSubmit={submit} className="card p-5 grid gap-4" noValidate>
      <div>
        <h2 className="text-display-sm font-semibold">{d.getLetter}</h2>
        <p className="mt-1 text-small text-muted">{d.getLetterSub}</p>
        {keepsake ? (
          <dl className="mt-3 grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 text-small">
            <dt>{d.ksLetter}: {templateName(tpl, lang)}</dt><dd className="text-right">{money(tpl.price_mnt)}</dd>
            <dt>{d.ksItem}: {lang === 'en' ? keepsake.product.name_en : keepsake.product.name_mn} · {keepsake.choice.names}</dt><dd className="text-right">{money(keepsake.keepsakeMnt)}</dd>
            <dt>{d.ksShip}: {keepsake.choice.delivery.method === 'delivery' ? d.ksDeliver : d.ksPickup}</dt><dd className="text-right">{money(keepsake.deliveryMnt)}</dd>
            <dt className="font-semibold border-t border-hairline pt-1">{d.ksTotal}</dt><dd className="text-right font-semibold border-t border-hairline pt-1">{money(tpl.price_mnt + keepsake.keepsakeMnt + keepsake.deliveryMnt)}</dd>
          </dl>
        ) : <p className="mt-2 text-title font-semibold">{templateName(tpl, lang)} · {money(tpl.price_mnt)}</p>}
        <button type="button" className="btn-text text-small mt-1" onClick={onBack}>← {d.ksTitle}</button>
      </div>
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

