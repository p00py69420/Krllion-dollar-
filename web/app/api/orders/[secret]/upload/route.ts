import { db, rateLimit } from '@/lib/server';
import { orderBySecret } from '@/lib/orders';
import { fail, logError, ok } from '@/lib/http';
import { parseBody, ScreenshotRequest } from '@/lib/validation';

export const dynamic = 'force-dynamic';

/** Signed upload URL for the optional transfer screenshot. */
export async function POST(req: Request, { params }: { params: Promise<{ secret: string }> }) {
  const o = await orderBySecret((await params).secret);
  if (!o) return fail('not_found', 404);
  if (o.status !== 'awaiting_payment') return fail('status', 409);
  // A few tries per order is plenty for one transfer screenshot.
  const rl = await rateLimit('shot', o.id, 5, 48 * 60);
  if (!rl.ok) return fail('rate', 429);
  await rl.fail();
  const b = await parseBody(req, ScreenshotRequest);
  if (!b) return fail('type');
  const { ext } = b;
  const path = `orders/${o.id}/transfer-${Date.now()}.${ext}`;
  const { data, error } = await db().storage.from('media').createSignedUploadUrl(path);
  if (error || !data) { logError('shot url', error); return fail('server', 500); }
  return ok({ path, signedUrl: data.signedUrl });
}
