import { claimPayment, orderBySecret } from '@/lib/orders';
import { templateById } from '@/lib/view';
import { fail, ok } from '@/lib/http';
import { Claim, parseBody } from '@/lib/validation';

export const dynamic = 'force-dynamic';

/** "I've transferred": moves the order to payment_claimed and tells the owner on Telegram. Never sets paid. */
export async function POST(req: Request, { params }: { params: Promise<{ secret: string }> }) {
  const o = await orderBySecret((await params).secret);
  if (!o) return fail('not_found', 404);
  if (o.status === 'payment_claimed') return ok({ status: o.status });
  if (o.status !== 'awaiting_payment') return fail('status', 409, { status: o.status });
  const shot = (await parseBody(req, Claim))?.screenshotPath ?? null;
  const tpl = await templateById(o.template_id);
  const done = await claimPayment(o, typeof shot === 'string' ? shot : null, tpl ? `${tpl.name_en} / ${tpl.name_mn}` : '');
  return done ? ok({ status: 'payment_claimed' }) : fail('status', 409);
}
