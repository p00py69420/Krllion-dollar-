'use client';
import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import type { Lang } from '@/lib/types';
import { t, money } from '@/lib/i18n';
import { api } from '@/lib/client';
import { charLen, NAMES_MAX, UB_DISTRICTS, type KeepsakeChoice, type KeepsakeProduct } from '@/lib/keepsake-shared';

const Viewer = dynamic(() => import('./Viewer'), { ssr: false, loading: () => <div className="h-[340px] rounded-card bg-surface-strong grid place-items-center text-small text-muted">…</div> });

export type KeepsakePick = { choice: KeepsakeChoice; product: KeepsakeProduct; keepsakeMnt: number; deliveryMnt: number };

/** Optional step before "Get my letter". Skipping leaves the order exactly as before. */
export function KeepsakeStep({ id, editKey, lang, defaultNames, initial, onDone }: { id: string; editKey: string; lang: Lang; defaultNames: string; initial: KeepsakePick | null; onDone: (p: KeepsakePick | null) => void }) {
  const d = t(lang);
  const [data, setData] = useState<{ products: KeepsakeProduct[]; deliveryPrice: number; qrUrl: string } | null>(null);
  const [err, setErr] = useState('');
  const [on, setOn] = useState(!!initial);
  const [productId, setProductId] = useState(initial?.choice.productId ?? '');
  const [colorId, setColorId] = useState(initial?.choice.colorId ?? '');
  const [names, setNames] = useState(initial?.choice.names ?? defaultNames);
  const init = initial?.choice.delivery;
  const [method, setMethod] = useState<'pickup' | 'delivery'>(init?.method ?? 'pickup');
  const [address, setAddress] = useState(init?.method === 'delivery' ? init.address : '');
  const [district, setDistrict] = useState(init?.method === 'delivery' ? init.district : '');
  const [khoroo, setKhoroo] = useState(init?.method === 'delivery' ? String(init.khoroo) : '');
  const [phone, setPhone] = useState(init?.method === 'delivery' ? init.phone : '');
  const [problem, setProblem] = useState('');

  useEffect(() => {
    api<{ products: KeepsakeProduct[]; deliveryPrice: number; qrUrl: string }>(`/api/drafts/${id}/keepsake`, { editKey, cache: 'no-store' }).then(r => {
      if (!r.ok) { setErr(r.status === 0 ? d.network : d.errBody); return; }
      setData(r.data);
      const p = r.data.products.find(x => x.id === productId) ?? r.data.products[0];
      if (p) { setProductId(p.id); if (!p.colors.some(c => c.id === colorId)) setColorId(p.colors[0]?.id ?? ''); }
    });
  }, [id, editKey]); // eslint-disable-line react-hooks/exhaustive-deps

  if (err) return <div className="grid gap-3"><p className="text-small text-error" role="alert">{err}</p><button type="button" className="btn-primary" onClick={() => onDone(null)}>{d.ksSkip}</button></div>;
  if (!data) return <p className="text-small text-muted" role="status">{d.ksLoading}</p>;
  if (!data.products.length) { return <div className="grid gap-3"><p className="text-body">{d.ksSub}</p><button type="button" className="btn-primary" onClick={() => onDone(null)}>{d.next}</button></div>; }

  const product = data.products.find(p => p.id === productId) ?? data.products[0];
  const color = product.colors.find(c => c.id === colorId) ?? product.colors[0];
  const deliveryMnt = method === 'delivery' ? data.deliveryPrice : 0;
  const n = charLen(names);

  const confirm = () => {
    if (!on) return onDone(null);
    if (!names.trim() || n > NAMES_MAX) { setProblem(d.ksNamesBad); return; }
    const kh = Math.round(Number(khoroo));
    if (method === 'delivery' && (!address.trim() || !district || !(kh >= 1 && kh <= 50) || !/^[0-9]{8}$/.test(phone))) { setProblem(d.ksDeliveryBad); return; }
    setProblem('');
    onDone({
      product, keepsakeMnt: product.price_mnt, deliveryMnt,
      choice: { productId: product.id, colorId: color?.id ?? '', names: names.replace(/\s+/g, ' ').trim(), delivery: method === 'delivery' ? { method, address: address.trim(), district, khoroo: kh, phone } : { method: 'pickup' } }
    });
  };

  return (
    <div className="grid gap-5">
      <div>
        <h2 className="text-display-sm font-semibold">{d.ksTitle}</h2>
        <p className="mt-1 text-small text-muted">{d.ksSub}</p>
      </div>
      <div className="flex gap-2" role="group" aria-label={d.ksTitle}>
        <button type="button" className="pill" aria-pressed={!on} onClick={() => setOn(false)}>{d.ksRemove}</button>
        <button type="button" className="pill" aria-pressed={on} onClick={() => setOn(true)}>{d.ksAdd}</button>
      </div>

      {on && (
        <>
          <div>
            <Viewer modelUrl={product.model_url} colorHex={color?.hex ?? '#F1E9DA'} names={names} qrUrl={data.qrUrl} qrArea={product.qr_area} textArea={product.text_area} label={`${lang === 'en' ? product.name_en : product.name_mn}: ${names}`} />
            <p className="mt-2 text-caption text-muted">{d.ksDrag}. {d.ksQrNote}</p>
          </div>
          {data.products.length > 1 && (
            <fieldset><legend className="label">{d.ksProduct}</legend>
              <div className="flex flex-wrap gap-2">{data.products.map(p => <button key={p.id} type="button" className="pill" aria-pressed={p.id === product.id} onClick={() => { setProductId(p.id); setColorId(p.colors[0]?.id ?? ''); }}>{lang === 'en' ? p.name_en : p.name_mn} · {money(p.price_mnt)}</button>)}</div>
            </fieldset>
          )}
          {data.products.length === 1 && <p className="text-title font-semibold">{lang === 'en' ? product.name_en : product.name_mn} · {product.price_mnt ? money(product.price_mnt) : d.ksSoon}</p>}
          {product.colors.length > 0 && (
            <fieldset><legend className="label">{d.ksColor}: {color ? (lang === 'en' ? color.name_en : color.name_mn) : ''}</legend>
              <div className="flex gap-2">{product.colors.map(c => (
                <button key={c.id} type="button" aria-pressed={c.id === color?.id} aria-label={lang === 'en' ? c.name_en : c.name_mn} title={lang === 'en' ? c.name_en : c.name_mn} onClick={() => setColorId(c.id)}
                  className={`h-11 w-11 rounded-pill border ${c.id === color?.id ? 'border-2 border-accent' : 'border-hairline'}`} style={{ background: c.hex }} />
              ))}</div>
            </fieldset>
          )}
          <div>
            <label className="label" htmlFor="ksn">{d.ksNames}</label>
            <input id="ksn" className="field" value={names} onChange={e => setNames([...e.target.value].slice(0, NAMES_MAX).join(''))} aria-describedby="ksnh" />
            <p id="ksnh" className={`mt-1 text-caption ${n > NAMES_MAX || !names.trim() ? 'text-error' : 'text-muted'}`}>{d.ksNamesHint(n)}</p>
          </div>
          <fieldset className="grid gap-3"><legend className="label">{d.ksDelivery}</legend>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="pill" aria-pressed={method === 'pickup'} onClick={() => setMethod('pickup')}>{d.ksPickup}</button>
              <button type="button" className="pill" aria-pressed={method === 'delivery'} onClick={() => setMethod('delivery')}>{d.ksDeliver} · {data.deliveryPrice ? money(data.deliveryPrice) : d.ksFree}</button>
            </div>
            {method === 'delivery' && (
              <div className="grid gap-3">
                <div><label className="label" htmlFor="ksa">{d.ksAddress}</label><input id="ksa" className="field" autoComplete="street-address" value={address} maxLength={200} onChange={e => setAddress(e.target.value)} /></div>
                <div className="grid grid-cols-[1fr_110px] gap-3">
                  <div><label className="label" htmlFor="ksd">{d.ksDistrict}</label>
                    <select id="ksd" className="field" value={district} onChange={e => setDistrict(e.target.value)}><option value="">—</option>{UB_DISTRICTS.map(x => <option key={x} value={x}>{x}</option>)}</select></div>
                  <div><label className="label" htmlFor="ksk">{d.ksKhoroo}</label><input id="ksk" className="field" inputMode="numeric" value={khoroo} onChange={e => setKhoroo(e.target.value.replace(/\D/g, '').slice(0, 2))} /></div>
                </div>
                <div><label className="label" htmlFor="ksp">{d.ksDeliveryPhone}</label><input id="ksp" className="field" inputMode="numeric" autoComplete="tel-national" value={phone} onChange={e => setPhone(e.target.value.replace(/\D/g, '').slice(0, 8))} /></div>
              </div>
            )}
          </fieldset>
        </>
      )}
      {problem && <p className="text-small text-error" role="alert">{problem}</p>}
      <button type="button" className="btn-primary" onClick={confirm}>{on ? d.next : d.ksSkip}</button>
    </div>
  );
}
