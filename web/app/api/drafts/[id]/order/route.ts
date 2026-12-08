import { draftFromRequest } from '@/lib/draft-api';
import { createOrder } from '@/lib/orders';
import { orderProblems, withDefaults } from '@/lib/content';
import { fail, ok } from '@/lib/http';
import { parseBodyWithIssue, PlaceOrder } from '@/lib/validation';
import { rateLimit, clientIp } from '@/lib/server';
import { dict } from '@/lib/i18n';
import { checkKeepsake } from '@/lib/keepsake';
import { getSettings, nextSlot } from '@/lib/shop';

export const dynamic = 'force-dynamic';

/** "Get my letter": name, phone (8 digits), optional email, delivery. Creates the order and returns its private page secret once.
    The price always comes from admin settings, never from the browser. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const d = await draftFromRequest(req, id);
  if (!d) return fail('not_found', 404);
  const p = await parseBodyWithIssue(req, PlaceOrder);
  if (!p.data) {
    const [f] = p.issue;
    return fail(f === 'delivery' ? 'keepsake_delivery' : f === 'name' || f === 'phone' || f === 'email' ? f : 'invalid');
  }
  const { name, phone, email, lang, kind } = p.data;
  const content = { ...withDefaults(d.content), kind };
  const problems = orderProblems(content, dict[lang]);
  if (problems.length) return fail('content', 400, { problems });
  const s = await getSettings();
  const price = kind === 'keepsake' ? s.keepsakePrice : s.digitalEnabled ? s.digitalPrice : null;
  if (price == null) return fail('not_for_sale', 409);
  const rl = await rateLimit('order', await clientIp(), 10, 60);
  if (!rl.ok) return fail('rate', 429);
  await rl.fail();
  let keepsake = null;
  if (kind === 'keepsake') {
    const k = await checkKeepsake(content.keepsake, p.data.delivery, s.deliveryPrice);
    if (!k.stored) return fail(k.error ?? 'keepsake_product');
    keepsake = { stored: k.stored, deliveryMnt: k.deliveryMnt, ...(await nextSlot(s)) };
  }
  const r = await createOrder({ draftId: id, templateId: d.template_id, name, phone, email: email || null, priceMnt: price, keepsake });
  if ('error' in r) return r.error === 'open' ? fail('open', 409, { code: r.code }) : r.error === 'phone_busy' ? fail('phone_busy', 429) : fail('server', 500);
  return ok({ secret: r.secret, code: r.code, paymentCode: r.paymentCode });
}
