import { draftFromRequest } from '@/lib/draft-api';
import { createOrder } from '@/lib/orders';
import { orderProblems } from '@/lib/content';
import { templateById } from '@/lib/view';
import { body, fail, ok } from '@/lib/http';
import { rateLimit, clientIp } from '@/lib/server';
import { dict } from '@/lib/i18n';
import { checkKeepsake } from '@/lib/keepsake';

export const dynamic = 'force-dynamic';

/** "Get my letter": name, phone (8 digits), optional email. Creates the order and returns its private page secret once. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const d = await draftFromRequest(req, id);
  if (!d) return fail('not_found', 404);
  const b = await body(req);
  const name = String(b.name || '').trim().slice(0, 80);
  const phone = String(b.phone || '').replace(/\D/g, '');
  const email = String(b.email || '').trim().slice(0, 200);
  if (!name) return fail('name');
  if (!/^[0-9]{8}$/.test(phone)) return fail('phone');
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail('email');
  const tpl = await templateById(d.template_id);
  if (!tpl) return fail('template', 404);
  const lang = b.lang === 'en' ? 'en' : 'mn';
  const problems = orderProblems(d.content, tpl, dict[lang]);
  if (problems.length) return fail('content', 400, { problems });
  const rl = await rateLimit('order', await clientIp(), 10, 60);
  if (!rl.ok) return fail('rate', 429);
  await rl.fail();
  const k = b.keepsake ? await checkKeepsake(b.keepsake) : null;
  if (k && 'error' in k) return fail(k.error!);
  const r = await createOrder({ draftId: id, template: tpl, name, phone, email: email || null, keepsake: k });
  if ('error' in r) return r.error === 'open' ? fail('open', 409, { code: r.code }) : fail('server', 500);
  return ok({ secret: r.secret, code: r.code });
}
