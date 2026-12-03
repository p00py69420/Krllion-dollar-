import { NextResponse } from 'next/server';
import { fulfilOrder } from '@/lib/payments';

export const dynamic = 'force-dynamic';

/** Provider callback. Its body is not trusted: we only take the order id and re-check with the provider. */
async function handle(req: Request) {
  const order = new URL(req.url).searchParams.get('order') || '';
  if (!/^[0-9a-f-]{36}$/.test(order)) return NextResponse.json({ ok: false }, { status: 400 });
  const r = await fulfilOrder(order);
  return NextResponse.json({ ok: true, paid: r.paid });
}
export const GET = handle;
export const POST = handle;
