import Link from 'next/link';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { Header } from '@/components/shop/Header';
import { getUser } from '@/lib/supabase/server';
import { requireAdmin } from '@/lib/admin';
import { adminMarkPaid, adminReject, expireStaleOrders } from '@/lib/payments';
import { getLang } from '@/lib/lang';
import { t, money } from '@/lib/i18n';
import { ConfirmButton } from '@/app/letters/ConfirmButton';

export const metadata = { title: 'Orders', robots: { index: false } };
export const dynamic = 'force-dynamic';

const STATUSES = ['payment_claimed', 'awaiting_payment', 'paid', 'rejected', 'expired'] as const;
type Row = {
  id: string; code: string | null; amount_mnt: number; base_amount_mnt: number | null; status: string; provider: string;
  created_at: string; claimed_at: string | null; screenshot_path: string | null; reject_reason: string | null; letter_id: string;
  templates: { name_mn: string; name_en: string } | null; letters: { recipient_name: string } | null;
};

async function markPaid(formData: FormData) {
  'use server';
  const admin = await requireAdmin(); // never trust the client: role checked here, on the server
  if (!admin) redirect('/');
  await adminMarkPaid(String(formData.get('id')), admin.user.id);
  revalidatePath('/admin/orders');
}
async function reject(formData: FormData) {
  'use server';
  const admin = await requireAdmin();
  if (!admin) redirect('/');
  const reason = String(formData.get('reason') || '').trim();
  if (!reason) return;
  await adminReject(String(formData.get('id')), admin.user.id, reason);
  revalidatePath('/admin/orders');
}

export default async function AdminOrders({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { user } = await getUser();
  if (!user) redirect('/login?next=/admin/orders');
  const lang = await getLang();
  const d = t(lang);
  const admin = await requireAdmin();
  if (!admin) return (<><Header /><main className="mx-auto max-w-[720px] px-6 py-12"><p>{d.notAdmin}</p></main></>);

  await expireStaleOrders();
  const raw = (await searchParams).status;
  const status = (STATUSES as readonly string[]).includes(raw ?? '') ? raw! : 'payment_claimed';
  // Read through the admin's own session: the "admin reads all orders" RLS policy applies.
  const { data } = await admin.supabase.from('orders')
    .select('id, code, amount_mnt, base_amount_mnt, status, provider, created_at, claimed_at, screenshot_path, reject_reason, letter_id, templates(name_mn, name_en), letters(recipient_name)')
    .eq('status', status).order(status === 'payment_claimed' ? 'claimed_at' : 'created_at', { ascending: status !== 'paid' }).limit(200);
  const rows = (data ?? []) as unknown as Row[];
  const shots = rows.map(r => r.screenshot_path).filter((p): p is string => !!p);
  const urls: Record<string, string> = {};
  if (shots.length) {
    const { data: signed } = await admin.supabase.storage.from('media').createSignedUrls(shots, 600);
    signed?.forEach(s => { if (s.path && s.signedUrl) urls[s.path] = s.signedUrl; });
  }
  const fmt = (s: string) => new Date(s).toLocaleString('en-GB', { timeZone: 'Asia/Ulaanbaatar', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const open = status === 'payment_claimed' || status === 'awaiting_payment';

  return (
    <>
      <Header />
      <main className="mx-auto max-w-[1080px] px-6 py-10">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h1 className="text-display-xl font-bold">{d.ordersTitle}</h1>
          <Link href="/admin" className="btn-text text-small">{d.adminTitle}</Link>
        </div>
        <nav className="mt-4 flex gap-2 overflow-x-auto pb-2" aria-label="Status">
          {STATUSES.map(s => <Link key={s} href={`/admin/orders?status=${s}`} className="pill" aria-pressed={s === status}>{d.orderStatus[s]}</Link>)}
        </nav>
        {rows.length === 0 ? <p className="py-12 text-body text-muted">{d.noOrders}</p> : (
          <ul className="mt-4 flex flex-col gap-4">
            {rows.map(r => (
              <li key={r.id} className="card grid gap-4 p-5 sm:grid-cols-[160px_1fr]">
                <div>
                  {r.screenshot_path && urls[r.screenshot_path] ? (
                    <a href={urls[r.screenshot_path]} target="_blank" rel="noopener noreferrer" className="block">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={urls[r.screenshot_path]} alt={`${r.code}`} className="aspect-[3/4] w-full rounded-btn border border-hairline object-cover" />
                    </a>
                  ) : <div className="grid aspect-[3/4] w-full place-items-center rounded-btn bg-surface-soft text-caption text-muted">{d.noScreenshot}</div>}
                </div>
                <div>
                  <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                    <p className="text-display-sm font-semibold tabular-nums">{r.code ?? r.provider}</p>
                    <p className="text-display-sm font-semibold tabular-nums">{money(r.amount_mnt)}</p>
                  </div>
                  <p className="mt-1 text-small text-muted">
                    {r.templates ? `${r.templates.name_mn} / ${r.templates.name_en}` : ''}{r.base_amount_mnt ? `, ${money(r.base_amount_mnt)} + ${r.amount_mnt - r.base_amount_mnt}₮` : ''}
                  </p>
                  <p className="text-small text-muted">{d.recipient}: {r.letters?.recipient_name || '—'}</p>
                  <p className="text-small text-muted">{d.createdAt}: {fmt(r.created_at)}{r.claimed_at ? `, ${d.claimedAt}: ${fmt(r.claimed_at)}` : ''}</p>
                  {r.reject_reason && <p className="mt-1 text-small">{d.reason}: {r.reject_reason}</p>}
                  {open && (
                    <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-start">
                      <form action={markPaid}><input type="hidden" name="id" value={r.id} />
                        <ConfirmButton className="btn-primary" message={`${r.code}, ${money(r.amount_mnt)}?`}>{d.markPaid}</ConfirmButton></form>
                      <form action={reject} className="flex flex-1 flex-wrap gap-2">
                        <input type="hidden" name="id" value={r.id} />
                        <label htmlFor={'rr' + r.id} className="sr-only">{d.reason}</label>
                        <input id={'rr' + r.id} name="reason" required maxLength={300} placeholder={d.rejectReasonPh} className="field h-12 min-w-[200px] flex-1" />
                        <button type="submit" className="btn-secondary">{d.reject}</button>
                      </form>
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </main>
    </>
  );
}
