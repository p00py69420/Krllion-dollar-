import Link from 'next/link';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { Header } from '@/components/shop/Header';
import { getUser } from '@/lib/supabase/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { expireStaleOrders, issueNewLink, pendingHandoffs } from '@/lib/payments';
import { getLang } from '@/lib/lang';
import { t, money, templateName } from '@/lib/i18n';
import type { Template } from '@/lib/types';
import { CardArt } from '@/components/shop/CardArt';
import { ConfirmButton } from './ConfirmButton';

export const metadata = { title: 'Миний захидлууд / My letters', robots: { index: false } };
export const dynamic = 'force-dynamic';

type Row = { id: string; recipient_name: string; status: 'draft' | 'paid' | 'revoked'; opened_at: string | null; paid_at: string | null; updated_at: string; flower: 'rose'; light: 'morning'; paper: 'ivory'; templates: Template; replies: { body: string; created_at: string }[] };

async function owned(id: string) {
  const { supabase, user } = await getUser();
  if (!user) redirect('/login?next=/letters');
  const { data } = await supabase.from('letters').select('id, status, paid_at').eq('id', id).maybeSingle();
  return data;
}

async function revoke(formData: FormData) {
  'use server';
  const id = String(formData.get('id'));
  const l = await owned(id);
  if (!l || l.status !== 'paid') return;
  await supabaseAdmin().from('letters').update({ status: 'revoked', token_hash: null }).eq('id', id);
  await supabaseAdmin().from('token_handoffs').delete().eq('letter_id', id);
  revalidatePath('/letters');
}
async function newLink(formData: FormData) {
  'use server';
  const id = String(formData.get('id'));
  const l = await owned(id);
  if (!l || !l.paid_at) return;
  await issueNewLink(id);
  redirect(`/letters/${id}/done`);
}
async function deleteDraft(formData: FormData) {
  'use server';
  const { supabase } = await getUser();
  await supabase.from('letters').delete().eq('id', String(formData.get('id'))).eq('status', 'draft');
  revalidatePath('/letters');
}

export default async function Letters() {
  const { supabase, user } = await getUser();
  if (!user) redirect('/login?next=/letters');
  const lang = await getLang();
  const d = t(lang);
  const { data } = await supabase.from('letters')
    .select('id, recipient_name, status, opened_at, paid_at, updated_at, flower, light, paper, templates(*), replies(body, created_at)')
    .order('updated_at', { ascending: false });
  const rows = (data ?? []) as unknown as Row[];
  await expireStaleOrders();
  const { data: ords } = await supabase.from('orders').select('id, letter_id, status, code, amount_mnt, reject_reason, created_at')
    .eq('provider', 'bank').order('created_at', { ascending: false });
  const lastOrder = new Map<string, { id: string; status: string; code: string; amount_mnt: number; reject_reason: string | null }>();
  (ords ?? []).forEach(o => { if (!lastOrder.has(o.letter_id)) lastOrder.set(o.letter_id, o); });
  const ready = await pendingHandoffs(rows.filter(r => r.status === 'paid').map(r => r.id));
  const fmt = (s: string) => new Date(s).toLocaleDateString(lang === 'en' ? 'en-GB' : 'mn-MN', { year: 'numeric', month: 'long', day: 'numeric' });

  return (
    <>
      <Header />
      <main className="mx-auto max-w-[1080px] px-6 py-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-display-xl font-bold">{d.myLetters}</h1>
          <form action="/auth/signout" method="post"><button type="submit" className="btn-text text-small">{d.signOut}</button></form>
        </div>
        {rows.length === 0 ? (
          <div className="py-16"><p className="text-body text-muted">{d.lettersEmpty}</p><Link href="/" className="btn-primary mt-4">{d.startWriting}</Link></div>
        ) : (
          <ul className="mt-6 grid gap-6 sm:grid-cols-2">
            {rows.map(r => (
              <li key={r.id} className="card overflow-hidden">
                <div className="relative aspect-[16/9]"><CardArt slug={r.templates.slug} flower={r.flower} light={r.light} paper={r.paper} name={r.recipient_name} /></div>
                <div className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-title font-semibold">{r.recipient_name || '—'}</p>
                      <p className="text-small text-muted">{templateName(r.templates, lang)}</p>
                    </div>
                    <span className="rounded-pill border border-hairline px-[10px] py-1 text-badge font-semibold whitespace-nowrap">{d.status[r.status]}</span>
                  </div>
                  {r.status !== 'draft' && <p className="mt-2 text-small">{r.opened_at ? d.openedOn(fmt(r.opened_at)) : d.notOpened}</p>}
                  {r.status === 'draft' && lastOrder.get(r.id) && (() => { const o = lastOrder.get(r.id)!; return (
                    <div className="mt-3 rounded-btn bg-surface-soft p-3 text-small">
                      <p className="font-semibold">{d.orderStatus[o.status] ?? o.status}</p>
                      <p className="text-muted">{o.code}, {money(o.amount_mnt)}</p>
                      {o.status === 'rejected' && o.reject_reason && <p className="mt-1">{d.reason}: {o.reject_reason}</p>}
                      {o.status === 'expired' && <p className="mt-1">{d.expiredBody}</p>}
                    </div>); })()}
                  {ready.has(r.id) && <Link href={`/letters/${r.id}/done`} className="btn-primary mt-3 h-11">{d.getQr}</Link>}
                  {r.replies?.[0] && (
                    <blockquote className="mt-3 rounded-btn bg-surface-soft p-3 text-small"><p className="font-semibold">{d.reply}</p><p className="mt-1 whitespace-pre-line">{r.replies[0].body}</p></blockquote>
                  )}
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Link href={`/create/${r.id}`} className="btn-secondary h-11">{d.edit}</Link>
                    <Link href={`/create/${r.id}/preview`} className="btn-secondary h-11">{d.preview}</Link>
                    {r.status === 'draft' && (() => { const o = lastOrder.get(r.id); const openO = o && (o.status === 'awaiting_payment' || o.status === 'payment_claimed');
                      return <Link href={openO ? `/checkout/${r.id}/pay/${o!.id}` : `/checkout/${r.id}`} className="btn-primary h-11">{openO ? d.continuePayment : o && (o.status === 'rejected' || o.status === 'expired') ? d.tryAgain : d.pay}</Link>; })()}
                    {r.status !== 'draft' && (
                      <form action={newLink}><input type="hidden" name="id" value={r.id} /><ConfirmButton className="btn-secondary h-11" message={r.status === 'paid' ? d.revokeConfirm : ''}>{d.newLink}</ConfirmButton></form>
                    )}
                    {r.status === 'paid' && (
                      <form action={revoke}><input type="hidden" name="id" value={r.id} /><ConfirmButton className="btn-text h-11 text-small" message={d.revokeConfirm}>{d.revokeLink}</ConfirmButton></form>
                    )}
                    {r.status === 'draft' && (
                      <form action={deleteDraft}><input type="hidden" name="id" value={r.id} /><ConfirmButton className="btn-text h-11 text-small" message="">{d.deleteDraft}</ConfirmButton></form>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </main>
    </>
  );
}
