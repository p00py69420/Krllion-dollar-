import { cookies } from 'next/headers';
import { db } from '@/lib/server';
import { grantCookieName, grantValid, siteUrl } from '@/lib/token';
import { letterByToken } from '@/lib/letter';
import { after } from 'next/server';
import { notifyOwner } from '@/lib/notify';
import { fail, ok } from '@/lib/http';
import { parseBody, Reply } from '@/lib/validation';

export const dynamic = 'force-dynamic';

/** Heirloom only: the recipient may send one reply. */
export async function POST(req: Request) {
  const b = await parseBody(req, Reply);
  if (!b) return fail('not_found', 404);
  const text = b.body;
  const L = await letterByToken(b.token);
  if (!L || !L.tpl.features.reply) return fail('not_found', 404);
  if (L.draft.unlock_at && L.tpl.features.countdown && new Date(L.draft.unlock_at).getTime() > Date.now()) return fail('locked', 403);
  if (L.draft.password_hash && L.tpl.features.password && !grantValid(L.tokenHash, L.draft.password_hash, (await cookies()).get(grantCookieName(L.tokenHash))?.value)) return fail('locked', 403);
  const { error } = await db().from('replies').insert({ order_id: L.order.id, body: text });
  if (error) return fail('replied', 409);
  const code = L.order.code;
  after(() => notifyOwner({ subject: `Хайрт: reply on ${code}`, text: `💌 Хайрт: reply received on ${code}\n${siteUrl()}/admin` }));
  return ok();
}
