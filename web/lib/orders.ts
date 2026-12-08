import 'server-only';
import { db } from './server';
import { decryptToken, encryptToken, hashToken, newToken, siteUrl } from './token';
import { newOrderCode, uniqueAmount } from './payments/bank';
import { notifyOwner } from './notify';
import type { Template } from './types';
import { ensureShortId } from './keepsake';
import type { Delivery, KeepsakeColor, KeepsakeStatus } from './keepsake-shared';

export type OrderStatus = 'awaiting_payment' | 'payment_claimed' | 'paid' | 'rejected' | 'expired';
export type OrderRow = {
  id: string; draft_id: string; template_id: string; code: string; amount_mnt: number; base_amount_mnt: number;
  customer_name: string; phone: string; email: string | null; status: OrderStatus; screenshot_path: string | null;
  letter_token_hash: string | null; letter_token_enc: string | null; opened_at: string | null; claimed_at: string | null;
  paid_at: string | null; reject_reason: string | null; expires_at: string; created_at: string;
  keepsake: StoredKeepsake | null; keepsake_mnt: number; delivery_mnt: number; keepsake_status: KeepsakeStatus | null;
};
export type StoredKeepsake = { productId: string; product: { name_mn: string; name_en: string }; color: KeepsakeColor | undefined; colorId: string; names: string; delivery: Delivery };
export const OPEN: OrderStatus[] = ['awaiting_payment', 'payment_claimed'];

export async function expireStale() { await db().rpc('expire_stale_orders'); }

/** Order page lookup by its secret link. */
export async function orderBySecret(secret: string) {
  if (!/^[A-Za-z0-9_-]{43}$/.test(secret)) return null;
  await expireStale();
  const { data } = await db().from('orders').select('*').eq('order_secret_hash', hashToken(secret)).maybeSingle();
  return data as OrderRow | null;
}

/** "Get my letter": one open order per draft. Returns the secret for /o/[secret] (shown once, never stored). */
export async function createOrder(o: { draftId: string; template: Template; name: string; phone: string; email: string | null; keepsake?: { stored: StoredKeepsake; keepsakeMnt: number; deliveryMnt: number } | null }) {
  const k = o.keepsake ?? null;
  const base = o.template.price_mnt + (k ? k.keepsakeMnt + k.deliveryMnt : 0);
  await expireStale();
  const { data: open } = await db().from('orders').select('code').eq('draft_id', o.draftId).in('status', OPEN).maybeSingle();
  if (open) return { error: 'open' as const, code: open.code as string };
  // At most 3 unpaid orders per phone number, so one person can't tie up the unique amounts.
  const { count } = await db().from('orders').select('id', { count: 'exact', head: true }).eq('phone', o.phone).in('status', OPEN);
  if ((count ?? 0) >= 3) return { error: 'phone_busy' as const };
  for (let i = 0; i < 30; i++) {
    const secret = newToken();
    const { data, error } = await db().from('orders').insert({
      draft_id: o.draftId, template_id: o.template.id, code: newOrderCode(), base_amount_mnt: base,
      amount_mnt: uniqueAmount(base, i >= 10), customer_name: o.name, phone: o.phone, email: o.email,
      keepsake: k?.stored ?? null, keepsake_mnt: k?.keepsakeMnt ?? 0, delivery_mnt: k?.deliveryMnt ?? 0,
      order_secret_hash: hashToken(secret)
    }).select('code').single();
    if (data) return { secret, code: data.code as string };
    if (error?.code !== '23505') { console.error('[order create]', error?.message); return { error: 'failed' as const }; }
  }
  return { error: 'failed' as const };
}

export async function claimPayment(order: OrderRow, screenshotPath: string | null, templateName: string) {
  const path = screenshotPath && screenshotPath.startsWith(`orders/${order.id}/`) && !screenshotPath.includes('..') ? screenshotPath : null;
  const { data } = await db().from('orders').update({ status: 'payment_claimed', claimed_at: new Date().toISOString(), ...(path ? { screenshot_path: path } : {}) })
    .eq('id', order.id).eq('status', 'awaiting_payment').select('id').maybeSingle();
  if (!data) return false;
  const k = order.keepsake;
  const ks = k ? `\n+ Keepsake: ${k.product.name_en}, ${k.color?.name_en ?? ''}, "${k.names}", ${k.delivery.method === 'delivery' ? `delivery to ${k.delivery.district} ${k.delivery.khoroo}-р хороо` : 'pickup'}` : '';
  await notifyOwner(`Хайрт: "I've transferred"\n${order.code}\n${order.amount_mnt.toLocaleString('en-US')}₮\n${templateName}${ks}\n${order.customer_name}, ${order.phone}${path ? '\nScreenshot attached' : ''}\n${siteUrl()}/admin`);
  return true;
}

/** Admin only. The one place an order becomes paid: issues the letter link (hash for lookups, encrypted copy for the order page). */
export async function markPaid(orderId: string) {
  const token = newToken();
  const now = new Date().toISOString();
  const { data: o } = await db().from('orders').select('draft_id, keepsake').eq('id', orderId).maybeSingle();
  if (!o) return false;
  const { data } = await db().from('orders').update({
    status: 'paid', paid_at: now, reviewed_at: now,
    letter_token_hash: hashToken(token), letter_token_enc: encryptToken(token),
    ...(o.keepsake ? { keepsake_status: 'in_queue', keepsake_updated_at: now } : {})
  }).eq('id', orderId).in('status', OPEN).select('id').maybeSingle();
  // Every paid letter gets a permanent short QR link (/q/…) that survives link regeneration.
  if (data) await ensureShortId(o.draft_id);
  return !!data;
}
export async function setKeepsakeStatus(orderId: string, status: KeepsakeStatus) {
  await db().from('orders').update({ keepsake_status: status, keepsake_updated_at: new Date().toISOString() }).eq('id', orderId).eq('status', 'paid').not('keepsake', 'is', null);
}
export async function rejectOrder(orderId: string, reason: string) {
  const { data } = await db().from('orders').update({ status: 'rejected', reject_reason: reason.slice(0, 300), reviewed_at: new Date().toISOString() })
    .eq('id', orderId).in('status', OPEN).select('id').maybeSingle();
  return !!data;
}
/** Admin: new letter link (old QR stops working), or revoke (no link until regenerated). */
export async function regenerateLink(orderId: string) {
  const token = newToken();
  await db().from('orders').update({ letter_token_hash: hashToken(token), letter_token_enc: encryptToken(token) }).eq('id', orderId).eq('status', 'paid');
}
export async function revokeLink(orderId: string) {
  await db().from('orders').update({ letter_token_hash: null, letter_token_enc: null }).eq('id', orderId).eq('status', 'paid');
}
export const letterTokenOf = (o: OrderRow) => decryptToken(o.letter_token_enc);
