import { draftFromRequest } from '@/lib/draft-api';
import { deliveryPrice, ensureShortId, listProducts, shortUrl } from '@/lib/keepsake';
import { fail, logError, ok } from '@/lib/http';

export const dynamic = 'force-dynamic';

/** Keepsake step: products, delivery price, and this letter's permanent QR link (shown live on the 3D preview). */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const d = await draftFromRequest(req, id);
  if (!d) return fail('not_found', 404);
  try {
    const [products, delivery, short] = await Promise.all([listProducts(), deliveryPrice(), ensureShortId(id)]);
    return ok({ products, deliveryPrice: delivery, qrUrl: shortUrl(short) });
  } catch (e) { logError('keepsake step', e); return fail('server', 500); }
}
