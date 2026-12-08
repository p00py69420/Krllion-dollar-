import 'server-only';
import { after } from 'next/server';
import { randomInt } from 'crypto';
import { db } from './server';
import { decryptToken, encryptToken, hashToken, newToken, siteUrl } from './token';
import { newOrderCode, uniqueAmount } from './payments/bank';
import { notifyCustomer, notifyOwner, type CustomerNotice } from './notify';
import { customerPaidNote, customerRejectedNote, ownerClaimNote } from './messages';
import { ensureShortId } from './keepsake';
import type { Delivery, KeepsakeColor, KeepsakeStatus } from './keepsake-shared';

export type OrderStatus = 'awaiting_payment' | 'payment_claimed' | 'paid' | 'rejected' | 'expired';
export type OrderRow = {
  id: string; draft_id: string; template_id: string; code: string; amount_mnt: number; base_amount_mnt: number;
  customer_name: string; phone: string; email: string | null; status: OrderStatus; screenshot_path: string | null;
  letter_token_hash: string | null; letter_token_enc: string | null; opened_at: string | null; claimed_at: string | null;
  paid_at: string | null; reject_reason: string | null; expires_at: string; created_at: string;
  keepsake: StoredKeepsake | null; keepsake_mnt: number; delivery_mnt: number; keepsake_status: KeepsakeStatus | null;
  payment_code: string | null; order_secret_enc: string | null; production_day: string | null; ready_on: string | null; reviewed_at: string | null; reviewed_by: string | null; customer_notice: CustomerNotice | null;
};
export type StoredKeepsake = { productId: string; product: { name_mn: string; name_en: string }; color: KeepsakeColor | undefined; colorId: string; names: string; delivery: Delivery };
export const OPEN: OrderStatus[] = ['awaiting_payment', 'payment_claimed'];

export async function expireStale() { await db().rpc('expire_stale_orders'); }

/** 6 digits, never starting with 0, so it survives being typed into a number field or a spreadsheet. */
export const newPaymentCode = () => String(randomInt(100000, 1000000));

/** The customer's private order page, for emails. Orders made before the link was stored point to /find. */
export const orderUrlOf = (o: Pick<OrderRow, 'order_secret_enc'>) => {
  const secret = decryptToken(o.order_secret_enc);
  return secret ? `${siteUrl()}/o/${secret}` : `${siteUrl()}/find`;
};

/** Order page lookup by its secret link. */
export async function orderBySecret(secret: string) {
  if (!/^[A-Za-z0-9_-]{43}$/.test(secret)) return null;
  await expireStale();
  const { data } = await db().from('orders').select('*').eq('order_secret_hash', hashToken(secret)).maybeSingle();
  return data as OrderRow | null;
}

/** "Get my letter": one open order per draft. Returns the secret for /o/[secret] (shown once, never stored in plain text).
    `priceMnt` is the product price from admin settings; keepsake orders also get a printer slot and a ready date. */
export async function createOrder(o: {
  draftId: string; templateId: string; name: string; phone: string; email: string | null; priceMnt: number;
  keepsake: { stored: StoredKeepsake; deliveryMnt: number; productionDay: string; readyOn: string } | null;
}) {
  const k = o.keepsake;
  const base = o.priceMnt + (k ? k.deliveryMnt : 0);
  await expireStale();
  const { data: open } = await db().from('orders').select('code').eq('draft_id', o.draftId).in('status', OPEN).maybeSingle();
  if (open) return { error: 'open' as const, code: open.code as string };
  // At most 3 unpaid orders per phone number, so one person can't tie up the unique amounts.
  const { count } = await db().from('orders').select('id', { count: 'exact', head: true }).eq('phone', o.phone).in('status', OPEN);
  if ((count ?? 0) >= 3) return { error: 'phone_busy' as const };
  for (let i = 0; i < 30; i++) {
    const secret = newToken();
    const { data, error } = await db().from('orders').insert({
      draft_id: o.draftId, template_id: o.templateId, code: newOrderCode(), payment_code: newPaymentCode(), base_amount_mnt: base,
      amount_mnt: uniqueAmount(base, i >= 10), customer_name: o.name, phone: o.phone, email: o.email,
      keepsake: k?.stored ?? null, keepsake_mnt: k ? o.priceMnt : 0, delivery_mnt: k?.deliveryMnt ?? 0,
      production_day: k?.productionDay ?? null, ready_on: k?.readyOn ?? null,
      order_secret_hash: hashToken(secret), order_secret_enc: encryptToken(secret)
    }).select('code, payment_code').single();
    if (data) return { secret, code: data.code as string, paymentCode: data.payment_code as string };
    if (error?.code !== '23505') { console.error('[order create]', error?.message); return { error: 'failed' as const }; }
  }
  return { error: 'failed' as const };
}

/** "I've transferred". The order is saved first; the owner is told after the response is sent, and a failed
    message is only logged, so the customer is never blocked by Telegram. */
export async function claimPayment(order: OrderRow, screenshotPath: string | null, templateName: string) {
  const path = screenshotPath && screenshotPath.startsWith(`orders/${order.id}/`) && !screenshotPath.includes('..') ? screenshotPath : null;
  const { data } = await db().from('orders').update({ status: 'payment_claimed', claimed_at: new Date().toISOString(), ...(path ? { screenshot_path: path } : {}) })
    .eq('id', order.id).eq('status', 'awaiting_payment').select('id').maybeSingle();
  if (!data) return false;
  after(() => notifyOwner(ownerClaimNote(order, templateName, !!path, `${siteUrl()}/admin/payments?q=${order.payment_code ?? order.code}`)));
  return true;
}

export type ConfirmResult = 'ok' | 'order_not_open' | 'txn_used' | 'txn_missing' | 'failed';

/** Admin only. The one place an order becomes paid (database function confirm_payment, all or nothing):
    optionally claims a bank transaction, issues the letter link, records who confirmed, then emails the customer. */
export async function markPaid(orderId: string, by: string, txnKey: string | null = null): Promise<{ result: ConfirmResult; notice?: CustomerNotice }> {
  const token = newToken();
  const { data: result, error } = await db().rpc('confirm_payment', {
    p_order: orderId, p_txn_key: txnKey, p_by: by, p_token_hash: hashToken(token), p_token_enc: encryptToken(token)
  });
  if (error) { console.error('[confirm_payment]', error.message); return { result: 'failed' }; }
  if (result !== 'ok') return { result: result as ConfirmResult };
  const { data: o } = await db().from('orders').select('draft_id, email, code, payment_code, order_secret_enc').eq('id', orderId).maybeSingle();
  if (!o) return { result: 'ok' };
  // Every paid letter gets a permanent short QR link (/q/…) that survives link regeneration.
  await ensureShortId(o.draft_id);
  const notice = await notifyCustomer({ email: o.email }, customerPaidNote(o, orderUrlOf(o)));
  await db().from('orders').update({ customer_notice: notice }).eq('id', orderId);
  return { result: 'ok', notice };
}
export async function setKeepsakeStatus(orderId: string, status: KeepsakeStatus) {
  await db().from('orders').update({ keepsake_status: status, keepsake_updated_at: new Date().toISOString() }).eq('id', orderId).eq('status', 'paid').not('keepsake', 'is', null);
}
export async function rejectOrder(orderId: string, reason: string, by: string): Promise<{ ok: boolean; notice?: CustomerNotice }> {
  const { data: o } = await db().from('orders').update({ status: 'rejected', reject_reason: reason.slice(0, 300), reviewed_at: new Date().toISOString(), reviewed_by: by })
    .eq('id', orderId).in('status', OPEN).select('email, code, payment_code, order_secret_enc').maybeSingle();
  if (!o) return { ok: false };
  const notice = await notifyCustomer({ email: o.email }, customerRejectedNote(o, reason.slice(0, 300), orderUrlOf(o)));
  await db().from('orders').update({ customer_notice: notice }).eq('id', orderId);
  return { ok: true, notice };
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
