import 'server-only';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { hashToken, newToken } from '@/lib/token';
import type { PaymentProvider, ProviderName } from './provider';
import { mockProvider } from './mock';
import { qpayProvider } from './qpay';

export const providers: Record<ProviderName, PaymentProvider> = { mock: mockProvider, qpay: qpayProvider };
export const activeProvider = (): PaymentProvider => providers[(process.env.PAYMENT_PROVIDER as ProviderName) === 'qpay' ? 'qpay' : 'mock'];

/**
 * The only place a letter becomes "paid". Asks the provider server-to-server, then marks the order paid,
 * issues a fresh link token (only its hash is stored) and holds the token for the sender to collect once.
 * Safe to call repeatedly (webhooks retry).
 */
export async function fulfilOrder(orderId: string): Promise<{ paid: boolean; letterId?: string }> {
  const db = supabaseAdmin();
  const { data: order } = await db.from('orders').select('*').eq('id', orderId).maybeSingle();
  if (!order) return { paid: false };
  if (order.status === 'paid') return { paid: true, letterId: order.letter_id };
  if (order.status !== 'pending') return { paid: false };

  const ok = await providers[order.provider as ProviderName].verifyPayment({ orderId, providerRef: order.provider_ref, amount: order.amount_mnt }).catch(() => false);
  if (!ok) return { paid: false };

  const now = new Date().toISOString();
  const { data: won } = await db.from('orders').update({ status: 'paid', paid_at: now }).eq('id', orderId).eq('status', 'pending').select('id').maybeSingle();
  if (!won) return { paid: true, letterId: order.letter_id }; // another request finished it

  const token = newToken();
  await db.from('letters').update({ status: 'paid', paid_at: now, token_hash: hashToken(token), template_id: order.template_id }).eq('id', order.letter_id);
  await db.from('token_handoffs').upsert({ letter_id: order.letter_id, token, expires_at: new Date(Date.now() + 3600_000).toISOString() });
  // Other pending orders for this letter are no longer needed.
  await db.from('orders').update({ status: 'cancelled' }).eq('letter_id', order.letter_id).eq('status', 'pending');
  return { paid: true, letterId: order.letter_id };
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
