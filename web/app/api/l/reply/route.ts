import { cookies } from 'next/headers';
import { db } from '@/lib/server';
import { grantCookieName, grantValid, siteUrl } from '@/lib/token';
import { letterByToken } from '@/lib/letter';
import { notifyOwner } from '@/lib/notify';
import { body, fail, ok } from '@/lib/http';

export const dynamic = 'force-dynamic';

/** Heirloom only: the recipient may send one reply. */
export async function POST(req: Request) {
  const b = await body(req);
  const text = String(b.body || '').trim().slice(0, 1000);
  const L = await letterByToken(String(b.token || ''));
  if (!L || !text || !L.tpl.features.reply) return fail('not_found', 404);
  if (L.draft.unlock_at && L.tpl.features.countdown && new Date(L.draft.unlock_at).getTime() > Date.now()) return fail('locked', 403);
  if (L.draft.password_hash && L.tpl.features.password && !grantValid(L.tokenHash, (await cookies()).get(grantCookieName(L.tokenHash))?.value)) return fail('locked', 403);
  const { error } = await db().from('replies').insert({ order_id: L.order.id, body: text });
  if (error) return fail('replied', 409);
  await notifyOwner(`Хайрт: reply received on ${L.order.code}\n${siteUrl()}/admin`);
  return ok();
}
