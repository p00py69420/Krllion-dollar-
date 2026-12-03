import 'server-only';
import { db } from './server';
import { decryptToken, encryptToken, hashToken, newToken, siteUrl } from './token';
import { newOrderCode, uniqueAmount } from './payments/bank';
import { notifyOwner } from './notify';
import type { Template } from './types';

export type OrderStatus = 'awaiting_payment' | 'payment_claimed' | 'paid' | 'rejected' | 'expired';
export type OrderRow = {
  id: string; draft_id: string; template_id: string; code: string; amount_mnt: number; base_amount_mnt: number;
  customer_name: string; phone: string; email: string | null; status: OrderStatus; screenshot_path: string | null;
  letter_token_hash: string | null; letter_token_enc: string | null; opened_at: string | null; claimed_at: string | null;
  paid_at: string | null; reject_reason: string | null; expires_at: string; created_at: string;
};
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
export async function createOrder(o: { draftId: string; template: Template; name: string; phone: string; email: string | null }) {
  await expireStale();
  const { data: open } = await db().from('orders').select('code').eq('draft_id', o.draftId).in('status', OPEN).maybeSingle();
  if (open) return { error: 'open' as const, code: open.code as string };
  for (let i = 0; i < 15; i++) {
    const secret = newToken();
    const { data, error } = await db().from('orders').insert({
      draft_id: o.draftId, template_id: o.template.id, code: newOrderCode(), base_amount_mnt: o.template.price_mnt,
      amount_mnt: uniqueAmount(o.template.price_mnt), customer_name: o.name, phone: o.phone, email: o.email,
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
  await notifyOwner(`Хайрт: "I've transferred"\n${order.code}\n${order.amount_mnt.toLocaleString('en-US')}₮\n${templateName}\n${order.customer_name}, ${order.phone}${path ? '\nScreenshot attached' : ''}\n${siteUrl()}/admin`);
  return true;
}

/** Admin only. The one place an order becomes paid: issues the letter link (hash for lookups, encrypted copy for the order page). */
export async function markPaid(orderId: string) {
  const token = newToken();
  const { data } = await db().from('orders').update({
    status: 'paid', paid_at: new Date().toISOString(), reviewed_at: new Date().toISOString(),
    letter_token_hash: hashToken(token), letter_token_enc: encryptToken(token)
  }).eq('id', orderId).in('status', OPEN).select('id').maybeSingle();
  return !!data;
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
