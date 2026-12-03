'use client';
import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import type { Flower, Lang, Light, Paper, Template } from '@/lib/types';
import { PAPER_HEX } from '@/lib/types';
import { dict, t } from '@/lib/i18n';
import { FlowerBed } from '@/components/letter/Flowers';

export function Card({ slug, name, letterLang, uiLang, flower, light, paper }: { slug: Template['slug']; name: string; letterLang: Lang; uiLang: Lang; flower: Flower; light: Light; paper: Paper }) {
  const d = t(uiLang);
  const [qr, setQr] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);
  useEffect(() => {
    const token = location.hash.slice(1);
    if (!/^[A-Za-z0-9_-]{43}$/.test(token)) { setMissing(true); return; }
    QRCode.toDataURL(`${location.origin}/l/${token}`, { errorCorrectionLevel: 'M', margin: 1, width: 800, color: { dark: '#222222', light: '#ffffff' } }).then(setQr);
  }, []);
  const dark = light === 'evening' || slug === 'heirloom';
  return (
    <main className="card-page">
      <style>{`
        @page { size: A6 portrait; margin: 0; }
        .card-page { min-height: 100dvh; background: #f2f2f2; display: flex; flex-direction: column; align-items: center; gap: 16px; padding: 24px 16px; }
        .a6 { position: relative; width: min(105mm, 92vw); aspect-ratio: 105 / 148; overflow: hidden; border-radius: 4px; box-shadow: rgba(0,0,0,.1) 0 4px 8px; }
        @media print { .card-page { background: none; padding: 0; } .no-print { display: none !important; } .a6 { width: 105mm; height: 148mm; box-shadow: none; border-radius: 0; } }
      `}</style>
      <div className={`a6 hx hx-t-${slug} hx-${dark ? 'evening' : 'morning'}`} style={{ minHeight: 0, ['--paper' as string]: PAPER_HEX[paper] }}>
        <div className="hx-sky"><div className={`hx-sky-base hx-sky-${dark ? 'evening' : 'morning'}`} /></div>
        <div style={{ position: 'absolute', inset: '9% 10% auto', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4mm', textAlign: 'center' }}>
          <p style={{ margin: 0, font: '700 12mm/1 var(--font-caveat), cursive', color: dark ? '#FBEFE2' : 'var(--wax)' }}>{name}</p>
          <div style={{ background: '#fff', padding: '3mm', borderRadius: '3mm', width: '52mm' }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {qr ? <img src={qr} alt="QR" style={{ width: '100%', display: 'block' }} /> : <div style={{ aspectRatio: '1' }} />}
          </div>
          <p style={{ margin: 0, font: '500 4.4mm/1.35 var(--font-cormorant), Georgia, serif', color: dark ? '#FBEFE2' : '#2B2420', maxWidth: '70mm' }}>{dict[letterLang].cardLine}</p>
        </div>
        <FlowerBed flower={flower} width={420} dense={1.2} className="hx-card-bed" />
      </div>
      {missing ? <p className="no-print max-w-[420px] text-center text-small text-error" role="alert">{d.cardNoToken}</p> : (
        <button type="button" className="btn-primary no-print" onClick={() => window.print()} disabled={!qr}>{d.print}</button>
      )}
    </main>
  );
}
