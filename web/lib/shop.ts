import 'server-only';
import { db } from './server';
import type { Offer } from './product';

/** One holiday: order by `orderBy` to have it in time. The banner text is written by the owner (Mongolian grammar). */
export type Cutoff = { orderBy: string; banner_mn: string; banner_en: string };
export type ShopSettings = {
  keepsakePrice: number | null;      // "Дурсгал + захидал"; null hides it
  digitalEnabled: boolean;           // "digital letter only", default off
  digitalPrice: number | null;
  deliveryPrice: number;             // Ulaanbaatar delivery
  dailyLimit: number;                // new keepsake orders the printer can start per day
  productionDays: number;            // days from production start to ready
  cutoffs: Cutoff[];
};

const KEYS = {
  keepsakePrice: 'keepsake_letter_price_mnt', digitalEnabled: 'digital_only_enabled', digitalPrice: 'digital_only_price_mnt',
  deliveryPrice: 'delivery_price_mnt', dailyLimit: 'keepsake_daily_limit', productionDays: 'production_days', cutoffs: 'holiday_cutoffs'
} as const;

const price = (v: unknown) => { const n = Number(v); return v != null && v !== '' && isFinite(n) && n > 0 ? Math.round(n) : null; };
const int = (v: unknown, d: number, lo: number, hi: number) => { const n = Number(v); return isFinite(n) && v != null ? Math.min(hi, Math.max(lo, Math.round(n))) : d; };
const ISO = /^\d{4}-\d{2}-\d{2}$/;

export async function getSettings(): Promise<ShopSettings> {
  const { data } = await db().from('settings').select('key, value').in('key', Object.values(KEYS));
  const v = Object.fromEntries((data ?? []).map(r => [r.key, r.value])) as Record<string, unknown>;
  const cut = Array.isArray(v[KEYS.cutoffs]) ? (v[KEYS.cutoffs] as Record<string, unknown>[]) : [];
  return {
    keepsakePrice: price(v[KEYS.keepsakePrice]),
    digitalEnabled: v[KEYS.digitalEnabled] === true,
    digitalPrice: price(v[KEYS.digitalPrice]),
    deliveryPrice: price(v[KEYS.deliveryPrice] ?? process.env.DELIVERY_PRICE_MNT) ?? 0,
    dailyLimit: int(v[KEYS.dailyLimit], 6, 1, 500),
    productionDays: int(v[KEYS.productionDays], 2, 0, 60),
    cutoffs: cut.filter(c => typeof c.orderBy === 'string' && ISO.test(c.orderBy))
      .map(c => ({ orderBy: c.orderBy as string, banner_mn: String(c.banner_mn ?? '').slice(0, 200), banner_en: String(c.banner_en ?? '').slice(0, 200) }))
      .sort((a, b) => a.orderBy.localeCompare(b.orderBy))
  };
}

export async function saveSettings(s: ShopSettings) {
  const now = new Date().toISOString();
  const rows = [
    { key: KEYS.keepsakePrice, value: s.keepsakePrice }, { key: KEYS.digitalEnabled, value: s.digitalEnabled },
    { key: KEYS.digitalPrice, value: s.digitalPrice }, { key: KEYS.deliveryPrice, value: s.deliveryPrice },
    { key: KEYS.dailyLimit, value: s.dailyLimit }, { key: KEYS.productionDays, value: s.productionDays }, { key: KEYS.cutoffs, value: s.cutoffs }
  ].map(r => ({ ...r, updated_at: now }));
  const { error } = await db().from('settings').upsert(rows);
  if (error) throw new Error(error.message);
}

/* ---------- production schedule (Ulaanbaatar dates) ---------- */

export const todayUB = (now = Date.now()) => new Date(now + 8 * 3600_000).toISOString().slice(0, 10);
export const addDays = (iso: string, n: number) => new Date(Date.parse(iso + 'T00:00:00Z') + n * 86400_000).toISOString().slice(0, 10);

/**
 * The first day from today with room on the printer, and when that order would be ready.
 * Counts keepsake orders that are waiting for payment, being checked or paid (expired and rejected free their slot).
 */
export async function nextSlot(s: ShopSettings, now = Date.now()) {
  const today = todayUB(now);
  const until = addDays(today, 60);
  const { data } = await db().from('orders').select('production_day')
    .not('keepsake', 'is', null).in('status', ['awaiting_payment', 'payment_claimed', 'paid']).gte('production_day', today).lte('production_day', until);
  const used = new Map<string, number>();
  for (const r of data ?? []) used.set(r.production_day as string, (used.get(r.production_day as string) ?? 0) + 1);
  let day = today;
  while ((used.get(day) ?? 0) >= s.dailyLimit && day < until) day = addDays(day, 1);
  return { productionDay: day, readyOn: addDays(day, s.productionDays) };
}

/** The next holiday banner, shown until its order-by date has passed (and at most 3 weeks before). */
export function holidayBanner(s: ShopSettings, now = Date.now()) {
  const today = todayUB(now);
  const c = s.cutoffs.find(x => x.orderBy >= today && x.orderBy <= addDays(today, 21));
  return c && (c.banner_mn || c.banner_en) ? { mn: c.banner_mn || c.banner_en, en: c.banner_en || c.banner_mn } : null;
}

/** Everything the shop and checkout show: prices only for options that are for sale. */
export async function currentOffer(): Promise<Offer & { settings: ShopSettings }> {
  const s = await getSettings();
  const slot = s.keepsakePrice != null ? await nextSlot(s) : null;
  return {
    settings: s,
    keepsakePrice: s.keepsakePrice,
    digitalPrice: s.digitalEnabled ? s.digitalPrice : null,
    deliveryPrice: s.deliveryPrice,
    readyOn: slot?.readyOn ?? null,
    banner: holidayBanner(s)
  };
}
