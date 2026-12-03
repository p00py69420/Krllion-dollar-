import 'server-only';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { hashToken, newToken, siteUrl } from '@/lib/token';
import { notifyOwner, sendEmail } from '@/lib/notify';
import type { PaymentProvider, ProviderName } from './provider';
import { mockProvider } from './mock';
import { qpayProvider } from './qpay';
import { bankProvider, BANK_HOURS, newOrderCode, uniqueAmount } from './bank';

export const providers: Record<ProviderName, PaymentProvider> = { mock: mockProvider, qpay: qpayProvider, bank: bankProvider };
export const activeProvider = (): PaymentProvider => {
  const p = process.env.PAYMENT_PROVIDER as ProviderName;
  return providers[p] ?? mockProvider;
};
const OPEN = ['awaiting_payment', 'payment_claimed'];

/**
 * The single place where an order becomes paid: marks the order, issues a fresh link token
 * (only its hash is stored on the letter) and holds the token for the sender to collect once.
 * `from` lists the statuses this transition is allowed from; the update is conditional, so it runs once.
 */
async function markOrderPaid(orderId: string, from: string[], extra: Record<string, unknown> = {}, holdDays = 0) {
  const db = supabaseAdmin();
  const now = new Date().toISOString();
  const { data: order } = await db.from('orders').update({ status: 'paid', paid_at: now, ...extra })
    .eq('id', orderId).in('status', from).select('id, letter_id, template_id, sender_id').maybeSingle();
  if (!order) return null;
  const token = newToken();
  await db.from('letters').update({ status: 'paid', paid_at: now, token_hash: hashToken(token), template_id: order.template_id }).eq('id', order.letter_id);
  const hold = holdDays ? holdDays * 864e5 : 3600_000;
  await db.from('token_handoffs').upsert({ letter_id: order.letter_id, token, expires_at: new Date(Date.now() + hold).toISOString() });
  await db.from('orders').update({ status: 'cancelled' }).eq('letter_id', order.letter_id).eq('status', 'pending');
  return order;
}

/** Automatic providers (mock, QPay): ask the provider server-to-server, then mark paid. Safe to repeat. */
export async function fulfilOrder(orderId: string): Promise<{ paid: boolean; letterId?: string }> {
  const db = supabaseAdmin();
  const { data: order } = await db.from('orders').select('*').eq('id', orderId).maybeSingle();
  if (!order) return { paid: false };
  if (order.status === 'paid') return { paid: true, letterId: order.letter_id };
  const prov = providers[order.provider as ProviderName];
  if (order.status !== 'pending' || prov.kind !== 'auto') return { paid: false };
  const ok = await prov.verifyPayment({ orderId, providerRef: order.provider_ref, amount: order.amount_mnt }).catch(() => false);
  if (!ok) return { paid: false };
  await markOrderPaid(orderId, ['pending']);
  return { paid: true, letterId: order.letter_id };
}

/* ---------------- manual bank transfer ---------------- */

export async function expireStaleOrders() {
  await supabaseAdmin().rpc('expire_stale_orders');
}

/** Reuse the letter's open bank order, or create one with a fresh code and unique amount. */
export async function openBankOrder(o: { letterId: string; senderId: string; templateId: string; price: number }) {
  const db = supabaseAdmin();
  await expireStaleOrders();
  const { data: open } = await db.from('orders').select('id').eq('letter_id', o.letterId).eq('provider', 'bank').in('status', OPEN).maybeSingle();
  if (open) return open.id as string;
  for (let i = 0; i < 12; i++) {
    const { data, error } = await db.from('orders').insert({
      letter_id: o.letterId, sender_id: o.senderId, template_id: o.templateId, provider: 'bank', status: 'awaiting_payment',
      code: newOrderCode(), base_amount_mnt: o.price, amount_mnt: uniqueAmount(o.price),
      expires_at: new Date(Date.now() + BANK_HOURS * 3600_000).toISOString()
    }).select('id').single();
    if (data) return data.id as string;
    if (error && error.code !== '23505') throw new Error('Could not create order'); // 23505: code or amount already open, try another
  }
  throw new Error('Could not find a free order code');
}

/** Customer says "I've paid". Only their own open order; the screenshot must sit in their own folder. */
export async function claimBankPayment(orderId: string, senderId: string, screenshotPath: string | null) {
  const db = supabaseAdmin();
  const path = screenshotPath && screenshotPath.startsWith(`${senderId}/payments/`) && !screenshotPath.includes('..') ? screenshotPath : null;
  const { data: order } = await db.from('orders')
    .update({ status: 'payment_claimed', claimed_at: new Date().toISOString(), ...(path ? { screenshot_path: path } : {}) })
    .eq('id', orderId).eq('sender_id', senderId).eq('provider', 'bank').eq('status', 'awaiting_payment')
    .select('code, amount_mnt, templates(name_en, name_mn)').maybeSingle();
  if (!order) return false;
  const tpl = order.templates as unknown as { name_en: string; name_mn: string } | null;
  await notifyOwner(
    `Хайрт: payment claimed\n${order.code}\n${Number(order.amount_mnt).toLocaleString('en-US')}₮\n${tpl ? `${tpl.name_mn} / ${tpl.name_en}` : ''}${path ? '\nScreenshot attached in admin' : ''}\n${siteUrl()}/admin/orders`
  );
  return true;
}

/** Admin only (the caller checks the role): confirm a transfer, issue the link, email the sender. */
export async function adminMarkPaid(orderId: string, adminId: string) {
  const order = await markOrderPaid(orderId, OPEN, { reviewed_at: new Date().toISOString(), reviewed_by: adminId }, 14);
  if (!order) return false;
  const db = supabaseAdmin();
  const { data: u } = await db.auth.admin.getUserById(order.sender_id);
  if (u?.user?.email) {
    await sendEmail(u.user.email, 'Хайрт: таны захидал бэлэн боллоо / Your letter is ready',
      `Төлбөр баталгаажлаа. QR кодоо эндээс аваарай:\nPayment confirmed. Get your QR code here:\n\n${siteUrl()}/letters/${order.letter_id}/done\n\nХайрт`);
  }
  return true;
}

/** Admin only: reject with a reason the customer will see. */
export async function adminReject(orderId: string, adminId: string, reason: string) {
  const { data } = await supabaseAdmin().from('orders')
    .update({ status: 'rejected', reject_reason: reason.slice(0, 300), reviewed_at: new Date().toISOString(), reviewed_by: adminId })
    .eq('id', orderId).in('status', OPEN).select('id').maybeSingle();
  return !!data;
}

/** Issue a new link for a paid letter (the old QR stops working). */
export async function issueNewLink(letterId: string) {
  const db = supabaseAdmin();
  const token = newToken();
  await db.from('letters').update({ status: 'paid', token_hash: hashToken(token) }).eq('id', letterId).not('paid_at', 'is', null);
  await db.from('token_handoffs').upsert({ letter_id: letterId, token, expires_at: new Date(Date.now() + 3600_000).toISOString() });
}

/** Hand the token to the sender once, then forget it. */
export async function claimToken(letterId: string): Promise<string | null> {
  const db = supabaseAdmin();
  const { data } = await db.from('token_handoffs').delete().eq('letter_id', letterId).gt('expires_at', new Date().toISOString()).select('token').maybeSingle();
  return data?.token ?? null;
}

/** Which of these letters have a QR code waiting to be collected. */
export async function pendingHandoffs(letterIds: string[]) {
  if (!letterIds.length) return new Set<string>();
  const { data } = await supabaseAdmin().from('token_handoffs').select('letter_id').in('letter_id', letterIds).gt('expires_at', new Date().toISOString());
  return new Set((data ?? []).map(r => r.letter_id as string));
}
