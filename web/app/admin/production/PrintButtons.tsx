'use client';
import { useState } from 'react';

/** Downloads: QR.svg, QR plate STL (raised 0.6 mm), names STL. Everything is generated in this browser. */
export function PrintButtons({ code, url, names }: { code: string; url: string; names: string }) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const run = async () => {
    setBusy(true); setMsg('');
    try {
      // three.js and the font load only when the button is pressed.
      const { namesGeometry, qrPlateGeometry, qrSvg, save, toStl } = await import('@/components/keepsake/printFiles');
      save(`${code}-qr.svg`, await qrSvg(url), 'image/svg+xml');
      const plate = qrPlateGeometry(url);
      save(`${code}-qr-plate.stl`, toStl(plate.geometry).buffer as ArrayBuffer, 'model/stl');
      const text = await namesGeometry(names);
      save(`${code}-names.stl`, toStl(text).buffer as ArrayBuffer, 'model/stl');
      setMsg(`3 files · QR ${plate.modules}×${plate.modules} modules, ${plate.moduleMm.toFixed(2)} mm each`);
    } catch (e) { setMsg('Could not make the files: ' + (e instanceof Error ? e.message : String(e))); }
    setBusy(false);
  };
  return (
    <div>
      <button type="button" className="btn-primary h-11" disabled={busy} onClick={run}>{busy ? 'Making files…' : 'Download print files'}</button>
      {msg && <p className="mt-1 text-caption text-muted" role="status">{msg}</p>}
    </div>
  );
}
