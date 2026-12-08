import Link from 'next/link';
import { adminConfigured, isAdmin } from '@/lib/admin-auth';
import { db, signedUrls } from '@/lib/server';
import { expireStale, letterTokenOf, type OrderRow, type OrderStatus } from '@/lib/orders';
import { letterUrl } from '@/lib/token';
import { money, dict } from '@/lib/i18n';
import { Login } from './Login';
import { logout, markPaidAction, rejectAction, regenerateAction, revokeAction } from './actions';

export const dynamic = 'force-dynamic';
const TABS: OrderStatus[] = ['payment_claimed', 'awaiting_payment', 'paid', 'rejected', 'expired'];
const d = dict.mn;

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ s?: string }> }) {
  if (!adminConfigured()) return <Shell><h1 className="text-display-lg font-semibold">Admin is not set up</h1><p className="mt-2 text-body"><Link className="underline" href="/admin/setup">Make a password hash</Link>, paste it into ADMIN_PASSWORD_HASH in Vercel, then redeploy.</p></Shell>;
  if (!(await isAdmin())) return <Shell><h1 className="text-display-lg font-semibold">Хайрт admin</h1><Login /></Shell>;

  const s = TABS.includes((await searchParams).s as OrderStatus) ? ((await searchParams).s as OrderStatus) : 'payment_claimed';
  await expireStale();
  const [{ data }, counts, { data: tpls }] = await Promise.all([
    db().from('orders').select('*').eq('status', s).order('created_at', { ascending: false }).limit(100),
    Promise.all(TABS.map(async st => (await db().from('orders').select('id', { count: 'exact', head: true }).eq('status', st)).count ?? 0)),
    db().from('templates').select('id, name_en')
  ]);
  const orders = (data ?? []) as OrderRow[];
  const shots = await signedUrls(orders.map(o => o.screenshot_path ?? ''), 600);
  const tname = Object.fromEntries((tpls ?? []).map(x => [x.id, x.name_en]));
  const { data: replies } = await db().from('replies').select('order_id, body').in('order_id', orders.map(o => o.id).concat('00000000-0000-0000-0000-000000000000'));
  const replyOf = Object.fromEntries((replies ?? []).map(r => [r.order_id, r.body]));

  return (
    <Shell wide>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-display-lg font-semibold">{d.ordersTitle}</h1>
        <div className="flex gap-2"><Link href="/admin/production" className="btn-secondary h-11">Production</Link><Link href="/admin/keepsakes" className="btn-secondary h-11">Keepsakes</Link><Link href="/admin/templates" className="btn-secondary h-11">{d.templatesTitle}</Link><form action={logout}><button className="btn-text">{d.signOut}</button></form></div>
      </div>
      <nav className="mt-4 flex gap-2 overflow-x-auto pb-2">
        {TABS.map((st, i) => <Link key={st} href={`/admin?s=${st}`} className="pill" aria-pressed={st === s}>{d.orderStatus[st]} ({counts[i]})</Link>)}
      </nav>
      {orders.length === 0 ? <p className="mt-8 text-body text-muted">{d.noOrders}</p> : (
        <ul className="mt-4 grid gap-4">
          {orders.map(o => {
            const tok = o.status === 'paid' ? letterTokenOf(o) : null;
            return (
              <li key={o.id} className="card p-4 grid gap-3 sm:grid-cols-[1fr_200px]">
                <div className="grid gap-1 text-small">
                  <p className="text-display-sm font-semibold">{o.code} · {money(o.amount_mnt)}</p>
                  <p>{tname[o.template_id] ?? '—'} · {o.customer_name} · <a className="underline" href={`tel:${o.phone}`}>{o.phone}</a>{o.email ? ` · ${o.email}` : ''}</p>
                  <p className="text-muted">Created {fmt(o.created_at)}{o.claimed_at ? ` · claimed ${fmt(o.claimed_at)}` : ''}{o.paid_at ? ` · paid ${fmt(o.paid_at)}` : ''}{o.opened_at ? ` · opened ${fmt(o.opened_at)}` : ''}</p>
                  {o.keepsake && <p>+ Keepsake: {o.keepsake.product.name_en}, {o.keepsake.color?.name_en}, “{o.keepsake.names}”, {o.keepsake.delivery.method === 'delivery' ? `delivery to ${o.keepsake.delivery.district}` : 'pickup'} · {money(o.keepsake_mnt)} + delivery {money(o.delivery_mnt)}</p>}
                  {o.reject_reason && <p>Reason: {o.reject_reason}</p>}
                  {tok && <p className="break-all">Link: <a className="underline" href={letterUrl(tok)} target="_blank" rel="noreferrer">{letterUrl(tok)}</a></p>}
                  {o.status === 'paid' && !tok && <p className="text-error">Link is off.</p>}
                  {replyOf[o.id] && <p className="rounded-btn bg-surface-soft p-2">Reply: {replyOf[o.id]}</p>}
                  {(o.status === 'awaiting_payment' || o.status === 'payment_claimed') && (
                    <div className="mt-2 flex flex-wrap gap-2 items-start">
                      <form action={markPaidAction}><input type="hidden" name="id" value={o.id} /><button className="btn-primary h-11">{d.markPaid}</button></form>
                      <form action={rejectAction} className="flex gap-2"><input type="hidden" name="id" value={o.id} /><input name="reason" className="field h-11 w-56" placeholder={d.rejectReasonPh} /><button className="btn-secondary h-11">{d.reject}</button></form>
                    </div>
                  )}
                  {o.status === 'paid' && (
                    <div className="mt-2 flex gap-2">
                      <form action={regenerateAction}><input type="hidden" name="id" value={o.id} /><button className="btn-secondary h-11">{d.regenerate}</button></form>
                      {tok && <form action={revokeAction}><input type="hidden" name="id" value={o.id} /><button className="btn-text text-error">{d.revoke}</button></form>}
                    </div>
                  )}
                </div>
                {/* eslint-disable-next-line @next/next/no-img-element -- private or generated image: must not go through the shared image optimizer cache */}
                <div>{o.screenshot_path && shots[o.screenshot_path] ? <a href={shots[o.screenshot_path]} target="_blank" rel="noreferrer"><img src={shots[o.screenshot_path]} alt="Transfer screenshot" className="w-full rounded-btn border border-hairline" /></a> : <p className="text-caption text-muted">{d.noScreenshot}</p>}</div>
              </li>
            );
          })}
        </ul>
      )}
    </Shell>
  );
}
const fmt = (s: string) => new Date(s).toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Asia/Ulaanbaatar' });
function Shell({ children, wide }: { children: React.ReactNode; wide?: boolean }) {
  return <main className={`mx-auto ${wide ? 'max-w-[1000px]' : 'max-w-[420px]'} px-4 py-10`}>{children}</main>;
}
