import type { Metadata } from 'next';
import Link from 'next/link';
import { getLang } from '@/lib/lang';
import { t } from '@/lib/i18n';
import { orderPage } from '@/lib/order-view';
import { PrintButton } from './PrintButton';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: { absolute: 'Хайрт' }, robots: { index: false, follow: false }, referrer: 'no-referrer' };

/** Print view: an A6 card with the recipient's name and the QR code. */
export default async function CardPage({ params }: { params: Promise<{ secret: string }> }) {
  const [{ secret }, lang] = await Promise.all([params, getLang()]);
  const data = await orderPage(secret);
  const d = t(lang);
  if (!data?.qr) return <main className="mx-auto max-w-[560px] px-6 py-16"><p className="text-body">{d.linkOff}</p><Link className="btn-primary mt-6" href={`/o/${secret}`}>{d.back}</Link></main>;
  const line = t(data.letterLang as 'mn' | 'en').cardLine;
  return (
    <main className="min-h-dvh bg-surface-soft py-8 print:bg-white print:py-0">
      <style>{`@page{size:A6 portrait;margin:0}@media print{.no-print{display:none!important}}`}</style>
      <div className="no-print mx-auto mb-6 flex max-w-[105mm] gap-3 px-2">
        <Link href={`/o/${secret}`} className="btn-secondary flex-1 h-11">{d.back}</Link>
        <PrintButton label={d.print} />
      </div>
      <article className="mx-auto flex h-[148mm] w-[105mm] flex-col items-center justify-between bg-[#FBF7EE] p-[9mm] text-center text-[#2B2420] shadow-float print:shadow-none" style={{ outline: '1.5px solid #B8913F', outlineOffset: '-5mm' }}>
        <div>
          <p className="text-[34px] leading-tight text-[#8E1B2E]" style={{ fontFamily: 'var(--font-caveat), cursive', fontWeight: 700 }}>{data.recipient || 'Хайрт'}</p>
          <p className="mt-2 text-[15px]" style={{ fontFamily: 'var(--font-cormorant), Georgia, serif', fontWeight: 500 }}>{line}</p>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element -- private or generated image: must not go through the shared image optimizer cache */}
        <img src={data.qr} alt="QR" className="h-[58mm] w-[58mm]" />
        <p className="text-[28px] text-[#8E1B2E]" style={{ fontFamily: 'var(--font-caveat), cursive', fontWeight: 700 }}>Хайрт</p>
      </article>
    </main>
  );
}
