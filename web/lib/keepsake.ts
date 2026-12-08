import 'server-only';
import { randomBytes } from 'crypto';
import { db } from './server';
import { siteUrl } from './token';
import { charLen, NAMES_MAX, UB_DISTRICTS, qrAreaOf, textAreaOf, type Delivery, type KeepsakeProduct } from './keepsake-shared';
import type { KeepsakeDesign } from './types';

export async function listProducts(all = false): Promise<KeepsakeProduct[]> {
  let q = db().from('keepsake_products').select('*').order('sort');
  if (!all) q = q.eq('active', true);
  const { data } = await q;
  return (data ?? []).map(p => ({ ...p, qr_area: qrAreaOf(p.qr_area), text_area: textAreaOf(p.text_area), colors: Array.isArray(p.colors) ? p.colors : [] })) as KeepsakeProduct[];
}

/** Check the keepsake design (from the draft) and the delivery (from checkout). Returns the clean stored value or an error code. */
export async function checkKeepsake(design: KeepsakeDesign | null, rawDelivery: unknown, deliveryPrice: number) {
  if (!design) return { error: 'keepsake_product' as const };
  const products = await listProducts();
  const p = products.find(x => x.id === design.productId);
  if (!p) return { error: 'keepsake_product' as const };
  const color = p.colors.find(c => c.id === design.colorId) ?? p.colors[0];
  const names = design.names.replace(/\s+/g, ' ').trim();
  if (!names || charLen(names) > NAMES_MAX) return { error: 'keepsake_names' as const };
  const d = (rawDelivery ?? {}) as Record<string, unknown>;
  let delivery: Delivery;
  if (d.method === 'delivery') {
    const address = String(d.address ?? '').trim().slice(0, 200), district = String(d.district ?? ''), khoroo = Math.round(Number(d.khoroo)), phone = String(d.phone ?? '').replace(/\D/g, '');
    if (!address || !UB_DISTRICTS.includes(district) || !(khoroo >= 1 && khoroo <= 50) || !/^[0-9]{8}$/.test(phone)) return { error: 'keepsake_delivery' as const };
    delivery = { method: 'delivery', address, district, khoroo, phone };
  } else delivery = { method: 'pickup' };
  return {
    stored: { productId: p.id, product: { name_mn: p.name_mn, name_en: p.name_en }, color, colorId: color?.id ?? '', names, delivery },
    deliveryMnt: delivery.method === 'delivery' ? deliveryPrice : 0
  };
}

/** 10 random base62 characters (≈ 59 bits): unguessable, short enough for a clean QR. */
export function newShortId() {
  const A = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
  let s = '';
  while (s.length < 10) for (const b of randomBytes(16)) if (b < 248 && s.length < 10) s += A[b % 62];
  return s;
}
export const shortUrl = (id: string) => `${siteUrl()}/q/${id}`;

/** The draft's permanent QR link, created the first time it's needed. */
export async function ensureShortId(draftId: string) {
  const { data } = await db().from('drafts').select('short_id').eq('id', draftId).maybeSingle();
  if (data?.short_id) return data.short_id as string;
  for (let i = 0; i < 5; i++) {
    const id = newShortId();
    const { data: up } = await db().from('drafts').update({ short_id: id }).eq('id', draftId).is('short_id', null).select('short_id').maybeSingle();
    if (up?.short_id) return up.short_id as string;
    const { data: again } = await db().from('drafts').select('short_id').eq('id', draftId).maybeSingle();
    if (again?.short_id) return again.short_id as string;
  }
  throw new Error('short id');
}
