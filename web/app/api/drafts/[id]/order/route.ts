import { draftFromRequest } from '@/lib/draft-api';
import { createOrder } from '@/lib/orders';
import { orderProblems } from '@/lib/content';
import { templateById } from '@/lib/view';
import { fail, ok } from '@/lib/http';
import { parseBodyWithIssue, PlaceOrder } from '@/lib/validation';
import { rateLimit, clientIp } from '@/lib/server';
import { dict } from '@/lib/i18n';
import { checkKeepsake } from '@/lib/keepsake';

export const dynamic = 'force-dynamic';

/** "Get my letter": name, phone (8 digits), optional email. Creates the order and returns its private page secret once. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const d = await draftFromRequest(req, id);
  if (!d) return fail('not_found', 404);
  const p = await parseBodyWithIssue(req, PlaceOrder);
  if (!p.data) {
    // Tell the page which field to fix.
    const [f, g] = p.issue;
    return fail(f === 'keepsake' ? (g === 'names' ? 'keepsake_names' : g === 'productId' || g === 'colorId' ? 'keepsake_product' : 'keepsake_delivery') : f === 'name' || f === 'phone' || f === 'email' ? f : 'invalid');
  }
  const { name, phone, email, lang } = p.data;
  const tpl = await templateById(d.template_id);
  if (!tpl) return fail('template', 404);
  const problems = orderProblems(d.content, tpl, dict[lang]);
  if (problems.length) return fail('content', 400, { problems });
  const rl = await rateLimit('order', await clientIp(), 10, 60);
  if (!rl.ok) return fail('rate', 429);
  await rl.fail();
  const k = p.data.keepsake ? await checkKeepsake(p.data.keepsake) : null;
  if (k && 'error' in k) return fail(k.error!);
  const r = await createOrder({ draftId: id, template: tpl, name, phone, email: email || null, keepsake: k });
  if ('error' in r) return r.error === 'open' ? fail('open', 409, { code: r.code }) : r.error === 'phone_busy' ? fail('phone_busy', 429) : fail('server', 500);
  return ok({ secret: r.secret, code: r.code, paymentCode: r.paymentCode });
}
