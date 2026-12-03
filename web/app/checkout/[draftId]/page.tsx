import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { Header } from '@/components/shop/Header';
import { getUser } from '@/lib/supabase/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { activeProvider, openBankOrder } from '@/lib/payments';
import { checkoutProblems } from '@/lib/letters';
import { siteUrl } from '@/lib/token';
import { getLang } from '@/lib/lang';
import { t, money, templateName } from '@/lib/i18n';
import type { LetterRow, Template } from '@/lib/types';
import { CardArt } from '@/components/shop/CardArt';

export const metadata = { title: 'Төлбөр / Payment', robots: { index: false } };
export const dynamic = 'force-dynamic';

async function load(draftId: string) {
  const { supabase, user } = await getUser();
  if (!user) redirect(`/login?next=/checkout/${draftId}`);
  const { data } = await supabase.from('letters')
    .select('id, sender_id, template_id, lang, recipient_name, signature, body, flower, light, paper, unlock_at, voice_path, status, paid_at, opened_at, created_at, updated_at, templates(*)')
    .eq('id', draftId).maybeSingle();
  if (!data) notFound();
  const { templates: template, ...letter } = data as unknown as LetterRow & { templates: Template };
  const { count } = await supabase.from('moments').select('id', { count: 'exact', head: true }).eq('letter_id', draftId);
  return { user, letter: letter as LetterRow, template, momentCount: count ?? 0 };
}

export default async function Checkout({ params }: { params: Promise<{ draftId: string }> }) {
  const { draftId } = await params;
  const { letter, template, momentCount } = await load(draftId);
  if (letter.status !== 'draft') redirect('/letters');
  const lang = await getLang();
  const d = t(lang);
  const problems = checkoutProblems(letter, template, momentCount, d);

  async function startPayment() {
    'use server';
    const { user, letter, template, momentCount } = await load(draftId);
    if (letter.status !== 'draft' || checkoutProblems(letter, template, momentCount, t('en')).length) redirect(`/checkout/${draftId}`);
    const provider = activeProvider();
    // The price comes from the templates table on the server, never from the browser.
    if (provider.name === 'bank') {
      const id = await openBankOrder({ letterId: letter.id, senderId: user.id, templateId: template.id, price: template.price_mnt });
      redirect(`/checkout/${draftId}/pay/${id}`);
    }
    const db = supabaseAdmin();
    const { data: order, error } = await db.from('orders')
      .insert({ letter_id: letter.id, sender_id: user.id, template_id: template.id, amount_mnt: template.price_mnt, provider: provider.name })
      .select('id').single();
    if (error || !order) throw new Error('Could not create order');
    const created = await provider.createPayment({
      orderId: order.id, amount: template.price_mnt, description: `Хайрт ${template.name_en}`,
      callbackUrl: `${siteUrl()}/api/payments/webhook/${provider.name}?order=${order.id}`
    });
    await db.from('orders').update({ provider_ref: created.providerRef, provider_data: created.data }).eq('id', order.id);
    redirect(`/checkout/${draftId}/pay/${order.id}`);
  }

  return (
    <>
      <Header />
      <main className="mx-auto max-w-[1080px] px-6 py-10">
        <Link href={`/create/${draftId}`} className="btn-text text-small">← {d.backToEditor}</Link>
        <h1 className="mt-2 text-display-xl font-bold">{d.checkoutTitle}</h1>
        <div className="mt-6 grid items-start gap-8 md:grid-cols-[minmax(0,1fr)_400px]">
          <div className="card overflow-hidden">
            <div className="relative aspect-[16/10]"><CardArt slug={template.slug} flower={letter.flower} light={letter.light} paper={letter.paper} name={letter.recipient_name} /></div>
            <div className="p-6">
              <p className="text-title font-semibold">{templateName(template, lang)}</p>
              <p className="mt-1 text-small text-muted">{letter.recipient_name || '—'}{letter.signature ? `, ${letter.signature}` : ''}</p>
              <p className="mt-1 text-small text-muted">{d.charCount([...letter.body].length, template.max_chars)}{template.max_moments ? `, ${momentCount}/${template.max_moments}` : ''}</p>
              <Link href={`/create/${draftId}/preview`} className="btn-secondary mt-4">{d.previewLetter}</Link>
            </div>
          </div>
          <aside className="card shadow-float p-6">
            <div className="flex items-baseline justify-between"><p className="text-title">{d.total}</p><p className="text-display-sm font-semibold">{money(template.price_mnt)}</p></div>
            {problems.length > 0 ? (
              <div className="mt-6" role="alert">
                <p className="text-small font-semibold text-error">{d.fixFirst}</p>
                <ul className="mt-2 list-disc pl-5 text-small text-error">{problems.map(p => <li key={p}>{p}</li>)}</ul>
                <Link href={`/create/${draftId}`} className="btn-secondary mt-4 w-full">{d.edit}</Link>
              </div>
            ) : (
              <form action={startPayment} className="mt-6"><button type="submit" className="btn-primary w-full">{d.payAndGetQr}</button></form>
            )}
          </aside>
        </div>
      </main>
    </>
  );
}
