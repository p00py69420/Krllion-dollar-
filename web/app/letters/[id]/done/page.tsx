import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import QRCode from 'qrcode';
import { Header } from '@/components/shop/Header';
import { getUser } from '@/lib/supabase/server';
import { claimToken, issueNewLink } from '@/lib/payments';
import { letterUrl } from '@/lib/token';
import { getLang } from '@/lib/lang';
import { t } from '@/lib/i18n';
import { CopyLink } from './CopyLink';

export const metadata = { title: 'Бэлэн / Ready', robots: { index: false } };
export const dynamic = 'force-dynamic';

/** Shows the new link once. The token is taken from the hand-off table and deleted in the same step. */
export default async function Done({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, user } = await getUser();
  if (!user) redirect(`/login?next=/letters/${id}/done`);
  const { data: letter } = await supabase.from('letters').select('id, recipient_name, status, paid_at').eq('id', id).maybeSingle();
  if (!letter) notFound();
  const d = t(await getLang());
  const token = letter.status === 'paid' ? await claimToken(id) : null;

  async function again() {
    'use server';
    const { supabase } = await getUser();
    const { data } = await supabase.from('letters').select('id, paid_at').eq('id', id).maybeSingle();
    if (data?.paid_at) await issueNewLink(id);
    redirect(`/letters/${id}/done`);
  }

  if (!token) {
    return (
      <>
        <Header />
        <main className="mx-auto max-w-[560px] px-6 py-12">
          <h1 className="text-display-xl font-bold">{d.doneTitle}</h1>
          <p className="mt-2 text-body text-muted">{d.linkGone}</p>
          <form action={again} className="mt-6"><button type="submit" className="btn-primary">{d.newLink}</button></form>
          <Link href="/letters" className="btn-text mt-4">{d.myLetters}</Link>
        </main>
      </>
    );
  }

  const url = letterUrl(token);
  const qr = await QRCode.toDataURL(url, { errorCorrectionLevel: 'M', margin: 2, width: 720, color: { dark: '#222222', light: '#ffffff' } });
  return (
    <>
      <Header />
      <main className="mx-auto max-w-[560px] px-6 py-12">
        <h1 className="text-display-xl font-bold">{d.doneTitle}</h1>
        <p className="mt-2 text-body text-muted">{d.doneBody}</p>
        <div className="card mt-6 p-6 text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={qr} alt="QR" className="mx-auto w-64 max-w-full" />
          <CopyLink url={url} copyLabel={d.copyLink} copiedLabel={d.copied} />
          <div className="mt-4 flex flex-wrap justify-center gap-3">
            <a href={`/letters/${id}/card#${token}`} className="btn-primary">{d.printCard}</a>
            <a href={qr} download={`hairt-qr-${letter.recipient_name || 'letter'}.png`} className="btn-secondary">{d.downloadQr}</a>
          </div>
        </div>
        <Link href="/letters" className="btn-text mt-6">{d.myLetters}</Link>
      </main>
    </>
  );
}
