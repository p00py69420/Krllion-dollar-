import { db } from '@/lib/server';
import { hashToken } from '@/lib/token';
import { fail, ok } from '@/lib/http';
import { TOKEN } from '@/lib/validation';

export const dynamic = 'force-dynamic';

/** Cheap status check for the order page, polled every 15 s while the order is open. Status only, nothing else. */
export async function GET(_req: Request, { params }: { params: Promise<{ secret: string }> }) {
  const secret = TOKEN.safeParse((await params).secret);
  if (!secret.success) return fail('not_found', 404);
  const { data } = await db().from('orders').select('status, expires_at').eq('order_secret_hash', hashToken(secret.data)).maybeSingle();
  if (!data) return fail('not_found', 404);
  // Unpaid and past its 48 hours: report it as expired now; the cron job closes it within 15 minutes.
  const status = data.status === 'awaiting_payment' && new Date(data.expires_at).getTime() < Date.now() ? 'expired' : data.status;
  return ok({ status });
}
