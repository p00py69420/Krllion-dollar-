import Link from 'next/link';
import { redirect } from 'next/navigation';
import { isAdmin } from '@/lib/admin-auth';
import { db } from '@/lib/server';
import { shortUrl } from '@/lib/keepsake';
import { KEEPSAKE_STEPS, type KeepsakeStatus } from '@/lib/keepsake-shared';
import type { OrderRow } from '@/lib/orders';
import { dict } from '@/lib/i18n';
import { keepsakeStatusAction, shortLinkAction } from '../actions';
import { PrintButtons } from './PrintButtons';

export const dynamic = 'force-dynamic';
const d = dict.mn;

/** Paid orders with a 3D keepsake: what to print and where it goes. */
export default async function Production({ searchParams }: { searchParams: Promise<{ s?: string }> }) {
  if (!(await isAdmin())) redirect('/admin');
  const q = (await searchParams).s;
  const s = KEEPSAKE_STEPS.includes(q as KeepsakeStatus) ? (q as KeepsakeStatus) : 'in_queue';
  const [{ data }, counts] = await Promise.all([
    db().from('orders').select('*').eq('status', 'paid').not('keepsake', 'is', null).eq('keepsake_status', s).order('paid_at', { ascending: true }).limit(100),
    Promise.all(KEEPSAKE_STEPS.map(async st => (await db().from('orders').select('id', { count: 'exact', head: true }).eq('status', 'paid').eq('keepsake_status', st)).count ?? 0))
  ]);
  const orders = (data ?? []) as OrderRow[];
  const { data: drafts } = await db().from('drafts').select('id, short_id, short_active').in('id', orders.map(o => o.draft_id).concat('00000000-0000-0000-0000-000000000000'));
  const dr = Object.fromEntries((drafts ?? []).map(x => [x.id, x]));

  return (
    <main className="mx-auto max-w-[1000px] px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-display-lg font-semibold">Production / Үйлдвэрлэл</h1>
        <nav className="flex gap-2"><Link href="/admin" className="btn-secondary h-11">{d.ordersTitle}</Link><Link href="/admin/keepsakes" className="btn-secondary h-11">Keepsake settings</Link></nav>
      </div>
      <nav className="mt-4 flex gap-2 overflow-x-auto pb-2">
        {KEEPSAKE_STEPS.map((st, i) => <Link key={st} href={`/admin/production?s=${st}`} className="pill" aria-pressed={st === s}>{d.ksStatus[st]} ({counts[i]})</Link>)}
      </nav>
      {orders.length === 0 ? <p className="mt-8 text-body text-muted">{d.noOrders}</p> : (
        <ul className="mt-4 grid gap-4">
          {orders.map(o => {
            const k = o.keepsake!;
            const draft = dr[o.draft_id];
            const url = draft?.short_id ? shortUrl(draft.short_id) : null;
            const i = KEEPSAKE_STEPS.indexOf(o.keepsake_status!);
            return (
              <li key={o.id} className="card p-4 grid gap-3 text-small">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="text-display-sm font-semibold">{o.code} · “{k.names}”</p>
                  <p className="text-muted">paid {o.paid_at ? new Date(o.paid_at).toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Asia/Ulaanbaatar' }) : ''}</p>
                </div>
                <p>{k.product.name_en} · <span className="inline-block h-3 w-3 rounded-pill align-middle border border-hairline" style={{ background: k.color?.hex }} /> {k.color?.name_en} ({k.color?.name_mn})</p>
                <p>{k.delivery.method === 'delivery'
                  ? <>Delivery: {k.delivery.district}, {k.delivery.khoroo}-р хороо, {k.delivery.address} · <a className="underline" href={`tel:${k.delivery.phone}`}>{k.delivery.phone}</a></>
                  : <>Pickup · {o.customer_name} · <a className="underline" href={`tel:${o.phone}`}>{o.phone}</a></>}</p>
                {url ? <p className="break-all text-muted">QR: {url} {draft.short_active ? '' : '(off)'}</p> : <p className="text-error">No short link yet.</p>}
                <div className="flex flex-wrap items-start gap-3">
                  {url && <Link href={`/admin/production/scan/${o.id}`} className="btn-secondary h-11">Test scan</Link>}
                  {url && <PrintButtons code={o.code} url={url} names={k.names} />}
                </div>
                <div className="flex flex-wrap gap-2 border-t border-hairline-soft pt-3">
                  {i > 0 && <form action={keepsakeStatusAction}><input type="hidden" name="id" value={o.id} /><input type="hidden" name="status" value={KEEPSAKE_STEPS[i - 1]} /><button className="btn-text">← {d.ksStatus[KEEPSAKE_STEPS[i - 1]]}</button></form>}
                  {i < KEEPSAKE_STEPS.length - 1 && <form action={keepsakeStatusAction}><input type="hidden" name="id" value={o.id} /><input type="hidden" name="status" value={KEEPSAKE_STEPS[i + 1]} /><button className="btn-primary h-11">→ {d.ksStatus[KEEPSAKE_STEPS[i + 1]]}</button></form>}
                  {draft && <form action={shortLinkAction} className="ml-auto"><input type="hidden" name="draft" value={draft.id} />{!draft.short_active && <input type="hidden" name="active" value="on" />}<button className="btn-text">{draft.short_active ? 'Turn printed QR off' : 'Turn printed QR on'}</button></form>}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
