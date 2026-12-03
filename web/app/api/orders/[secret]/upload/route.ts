import { db } from '@/lib/server';
import { orderBySecret } from '@/lib/orders';
import { body, fail, logError, ok } from '@/lib/http';

export const dynamic = 'force-dynamic';

/** Signed upload URL for the optional transfer screenshot. */
export async function POST(req: Request, { params }: { params: Promise<{ secret: string }> }) {
  const o = await orderBySecret((await params).secret);
  if (!o) return fail('not_found', 404);
  if (o.status !== 'awaiting_payment') return fail('status', 409);
  const ext = String((await body(req)).ext || '').toLowerCase();
  if (!['jpg', 'jpeg', 'png', 'webp'].includes(ext)) return fail('type');
  const path = `orders/${o.id}/transfer-${Date.now()}.${ext}`;
  const { data, error } = await db().storage.from('media').createSignedUploadUrl(path);
  if (error || !data) { logError('shot url', error); return fail('server', 500); }
  return ok({ path, signedUrl: data.signedUrl });
}
