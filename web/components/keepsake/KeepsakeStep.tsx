'use client';
import dynamic from 'next/dynamic';
import { useEffect } from 'react';
import type { DraftContent, Lang } from '@/lib/types';
import { t, money } from '@/lib/i18n';
import { charLen, defaultNames, NAMES_MAX, UB_DISTRICTS, type Delivery, type KeepsakeProduct } from '@/lib/keepsake-shared';
import { shortDate, type Offer } from '@/lib/product';

const Viewer = dynamic(() => import('./Viewer'), { ssr: false, loading: () => <div className="h-[340px] rounded-card bg-surface-strong grid place-items-center text-small text-muted">…</div> });

/** Editor step 1: shape, colour and names, with a live 3D preview carrying this letter's real QR code.
    "Digital letter only" appears only when the shop owner has turned it on and set a price. */
export function KeepsakeStep({ c, edit, lang, products, qrUrl, offer }: { c: DraftContent; edit: (p: Partial<DraftContent>) => void; lang: Lang; products: KeepsakeProduct[]; qrUrl: string; offer: Offer }) {
  const d = t(lang);
  const digital = offer.digitalPrice != null;
  const kind = c.kind === 'digital' && digital ? 'digital' : 'keepsake';
  const product = products.find(p => p.id === c.keepsake?.productId) ?? products[0];
  const color = product?.colors.find(x => x.id === c.keepsake?.colorId) ?? product?.colors[0];
  const names = c.keepsake?.names ?? defaultNames(c.signature, c.recipient);
  const n = charLen(names);

  // Start with the first shape and colour so the preview isn't empty.
  useEffect(() => {
    if (product && !c.keepsake) edit({ keepsake: { productId: product.id, colorId: color?.id ?? '', names } });
  }, [product?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const set = (p: Partial<NonNullable<DraftContent['keepsake']>>) =>
    edit({ keepsake: { productId: product?.id ?? '', colorId: color?.id ?? '', names, ...c.keepsake, ...p } });

  return (
    <div className="grid gap-6">
      {offer.banner && <p className="rounded-btn border-2 border-accent bg-accent/10 p-3 text-small font-semibold" role="note">🎄 {lang === 'en' ? offer.banner.en : offer.banner.mn}</p>}

      {digital && (
        <div className="grid gap-2 sm:grid-cols-2" role="group" aria-label={d.productName}>
          {offer.keepsakePrice != null && (
            <button type="button" className={`card p-4 text-left ${kind === 'keepsake' ? 'border-2 border-accent' : ''}`} aria-pressed={kind === 'keepsake'} onClick={() => edit({ kind: 'keepsake' })}>
              <span className="block text-title font-semibold">{d.kindKeepsake}</span>
              <span className="block text-small text-muted">{money(offer.keepsakePrice)}</span>
            </button>
          )}
          <button type="button" className={`card p-4 text-left ${kind === 'digital' ? 'border-2 border-accent' : ''}`} aria-pressed={kind === 'digital'} onClick={() => edit({ kind: 'digital' })}>
            <span className="block text-title font-semibold">{d.kindDigital}</span>
            <span className="block text-small text-muted">{money(offer.digitalPrice!)} · {d.kindDigitalHint}</span>
          </button>
        </div>
      )}

      {kind === 'keepsake' && (product ? (
        <>
          <div>
            <Viewer modelUrl={product.model_url} colorHex={color?.hex ?? '#F1E9DA'} names={names} qrUrl={qrUrl} qrArea={product.qr_area} textArea={product.text_area} label={`${lang === 'en' ? product.name_en : product.name_mn}: ${names}`} />
            <p className="mt-2 text-caption text-muted">{d.ksDrag}. {d.ksQrNote}{!product.model_url ? ` ${d.ksModelSoon}` : ''}</p>
          </div>
          {offer.keepsakePrice != null && (
            <p className="text-title font-semibold">{d.productName} · {money(offer.keepsakePrice)}{offer.readyOn && <span className="ml-2 text-small font-normal text-muted">{d.readyAround(shortDate(offer.readyOn))}</span>}</p>
          )}
          {products.length > 1 && (
            <fieldset><legend className="label">{d.ksProduct}</legend>
              <div className="flex flex-wrap gap-2">{products.map(p => <button key={p.id} type="button" className="pill" aria-pressed={p.id === product.id} onClick={() => set({ productId: p.id, colorId: p.colors[0]?.id ?? '' })}>{lang === 'en' ? p.name_en : p.name_mn}</button>)}</div>
            </fieldset>
          )}
          {product.colors.length > 0 && (
            <fieldset><legend className="label">{d.ksColor}: {color ? (lang === 'en' ? color.name_en : color.name_mn) : ''}</legend>
              <div className="flex gap-2">{product.colors.map(x => (
                <button key={x.id} type="button" aria-pressed={x.id === color?.id} aria-label={lang === 'en' ? x.name_en : x.name_mn} title={lang === 'en' ? x.name_en : x.name_mn} onClick={() => set({ colorId: x.id })}
                  className={`h-11 w-11 rounded-pill border ${x.id === color?.id ? 'border-2 border-accent' : 'border-hairline'}`} style={{ background: x.hex }} />
              ))}</div>
            </fieldset>
          )}
          <div>
            <label className="label" htmlFor="ksn">{d.ksNames}</label>
            <input id="ksn" className="field" value={names} placeholder="Сансар ♥ Номин" onChange={e => set({ names: [...e.target.value].slice(0, NAMES_MAX).join('') })} aria-describedby="ksnh" />
            <p id="ksnh" className={`mt-1 text-caption ${n > NAMES_MAX || !names.trim() ? 'text-error' : 'text-muted'}`}>{d.ksNamesHint(n)}</p>
          </div>
        </>
      ) : <p className="text-body text-muted">{d.ksLoading}</p>)}
    </div>
  );
}

/** Checkout: pickup or Ulaanbaatar delivery (fee from admin settings). */
export function DeliveryFields({ lang, value, onChange, deliveryPrice }: { lang: Lang; value: Delivery; onChange: (v: Delivery) => void; deliveryPrice: number }) {
  const d = t(lang);
  const v = value.method === 'delivery' ? value : { method: 'delivery' as const, address: '', district: '', khoroo: 0, phone: '' };
  const setD = (p: Partial<typeof v>) => onChange({ ...v, ...p });
  return (
    <fieldset className="grid gap-3"><legend className="label">{d.ksDelivery}</legend>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="pill" aria-pressed={value.method === 'pickup'} onClick={() => onChange({ method: 'pickup' })}>{d.ksPickup}</button>
        <button type="button" className="pill" aria-pressed={value.method === 'delivery'} onClick={() => onChange(v)}>{d.ksDeliver} · {deliveryPrice ? money(deliveryPrice) : d.ksFree}</button>
      </div>
      {value.method === 'delivery' && (
        <div className="grid gap-3">
          <div><label className="label" htmlFor="ksa">{d.ksAddress}</label><input id="ksa" className="field" autoComplete="street-address" value={v.address} maxLength={200} onChange={e => setD({ address: e.target.value })} /></div>
          <div className="grid grid-cols-[1fr_110px] gap-3">
            <div><label className="label" htmlFor="ksd">{d.ksDistrict}</label>
              <select id="ksd" className="field" value={v.district} onChange={e => setD({ district: e.target.value })}><option value="">—</option>{UB_DISTRICTS.map(x => <option key={x} value={x}>{x}</option>)}</select></div>
            <div><label className="label" htmlFor="ksk">{d.ksKhoroo}</label><input id="ksk" className="field" inputMode="numeric" value={v.khoroo || ''} onChange={e => setD({ khoroo: Number(e.target.value.replace(/\D/g, '').slice(0, 2)) || 0 })} /></div>
          </div>
          <div><label className="label" htmlFor="ksp">{d.ksDeliveryPhone}</label><input id="ksp" className="field" inputMode="numeric" autoComplete="tel-national" value={v.phone} onChange={e => setD({ phone: e.target.value.replace(/\D/g, '').slice(0, 8) })} /></div>
        </div>
      )}
    </fieldset>
  );
}
export const deliveryValid = (v: Delivery) => v.method === 'pickup' || (!!v.address.trim() && !!v.district && v.khoroo >= 1 && v.khoroo <= 50 && /^[0-9]{8}$/.test(v.phone));
