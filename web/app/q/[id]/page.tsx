import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { db } from '@/lib/server';
import { decryptToken } from '@/lib/token';
import { letterText } from '@/lib/i18n';
import { GateShell } from '@/app/l/[token]/parts';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: { absolute: 'Хайрт' }, robots: { index: false, follow: false }, referrer: 'no-referrer', openGraph: null, twitter: null };

/** Printed QR codes point here. The short id never changes, so a regenerated letter link keeps the print working. */
export default async function ShortLink({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let token: string | null = null;
  let waiting = false;
  if (/^[0-9A-Za-z]{10}$/.test(id)) {
    const { data: draft } = await db().from('drafts').select('id, short_active').eq('short_id', id).maybeSingle();
    if (draft?.short_active) {
      const { data: order } = await db().from('orders').select('status, letter_token_enc').eq('draft_id', draft.id)
        .in('status', ['paid', 'awaiting_payment', 'payment_claimed']).order('created_at', { ascending: false }).limit(1).maybeSingle();
      if (order?.status === 'paid') token = decryptToken(order.letter_token_enc);
      else if (order) waiting = true;
    }
  }
  if (token) redirect(`/l/${token}`);
  return (
    <GateShell flower="rose" table="oak" light="day">
      <h1>Хайрт</h1>
      {waiting ? (
        <>
          <p>Энэ захидал удахгүй нээгдэнэ. Дараа дахин уншуулаарай.</p>
          <p lang="en">This letter isn&apos;t open yet. Scan again a little later.</p>
        </>
      ) : (
        <>
          <p>{letterText.mn.invalid}</p>
          <p lang="en">{letterText.en.invalid}</p>
        </>
      )}
    </GateShell>
  );
}
