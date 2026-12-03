import Link from 'next/link';
import { redirect } from 'next/navigation';
import QRCode from 'qrcode';
import { isAdmin } from '@/lib/admin-auth';
import { db } from '@/lib/server';
import { shortUrl } from '@/lib/keepsake';

export const dynamic = 'force-dynamic';

/** Before printing: the exact QR (level H, quiet zone) as big as the screen allows, to scan with a phone. */
export default async function TestScan({ params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) redirect('/admin');
  const { id } = await params;
  const { data: o } = await db().from('orders').select('code, draft_id, keepsake').eq('id', id).maybeSingle();
  const { data: draft } = o ? await db().from('drafts').select('short_id, short_active').eq('id', o.draft_id).maybeSingle() : { data: null };
  if (!o || !draft?.short_id) return <main className="p-8"><p>No QR for this order yet.</p><Link className="btn-text" href="/admin/production">← Production</Link></main>;
  const url = shortUrl(draft.short_id);
  const svg = await QRCode.toString(url, { type: 'svg', errorCorrectionLevel: 'H', margin: 4 });
  return (
    <main className="min-h-dvh bg-white p-4 flex flex-col items-center gap-4">
      <div className="flex w-full max-w-[720px] items-center justify-between"><Link className="btn-text" href="/admin/production">← Production</Link><p className="text-small font-semibold">{o.code} · “{(o.keepsake as { names?: string })?.names}”</p></div>
      <div className="w-[min(92vw,80dvh)]" dangerouslySetInnerHTML={{ __html: svg }} />
      <p className="text-small text-muted break-all text-center">{url}{draft.short_active ? '' : ' — this printed QR is turned off'}</p>
      <p className="text-small text-center max-w-[60ch]">Scan with your phone. It should open the letter. Do this before every print.</p>
    </main>
  );
}
