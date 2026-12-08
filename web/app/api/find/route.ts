import { db, rateLimit, clientIp } from '@/lib/server';
import { encryptToken, hashToken, newToken } from '@/lib/token';
import { fail, ok } from '@/lib/http';
import { Find, parseBody } from '@/lib/validation';

export const dynamic = 'force-dynamic';

/** Phone + payment code or order code → a fresh private order link (the old one stops working). 5 tries per 15 min per IP. */
export async function POST(req: Request) {
  const rl = await rateLimit('find', await clientIp(), 5, 15);
  if (!rl.ok) return fail('rate', 429);
  await rl.fail();
  const b = await parseBody(req, Find);
  if (!b) return fail('not_found', 404);
  const { phone, code } = b;
  // A payment code (6 digits) or the order code (HT-…). Payment codes are reused after an order closes,
  // so with the phone number take the newest match.
  const byPayment = /^\d{6}$/.test(code);
  const { data } = await db().from('orders').select('id, code').eq(byPayment ? 'payment_code' : 'code', code).eq('phone', phone)
    .order('created_at', { ascending: false }).limit(1).maybeSingle();
  if (!data) return fail('not_found', 404);
  const secret = newToken();
  await db().from('orders').update({ order_secret_hash: hashToken(secret), order_secret_enc: encryptToken(secret) }).eq('id', data.id);
  return ok({ secret, code: data.code as string });
}
