'use client';
import dynamic from 'next/dynamic';
import { useState } from 'react';
import type { KeepsakeProduct, QrArea, TextArea } from '@/lib/keepsake-shared';
import { uploadSigned } from '@/lib/client';
import { modelUploadUrl, saveProduct } from '../actions';

const Viewer = dynamic(() => import('@/components/keepsake/Viewer'), { ssr: false });

/** Edit one product, upload its model, and place the QR and names on it with a live preview. */
export function ProductEditor({ product }: { product: KeepsakeProduct }) {
  const [p, setP] = useState(product);
  const [colors, setColors] = useState(JSON.stringify(product.colors, null, 2));
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const firstColor = (() => { try { return JSON.parse(colors)[0]?.hex ?? '#F1E9DA'; } catch { return '#F1E9DA'; } })();
  const setQ = (k: keyof QrArea, v: number) => setP({ ...p, qr_area: { ...p.qr_area, [k]: v } });
  const setT = (k: keyof TextArea, v: number) => setP({ ...p, text_area: { ...p.text_area, [k]: v } });
  const num = (label: string, v: number, on: (n: number) => void) => (
    <label className="text-caption">{label}<input type="number" step="0.5" className="field h-10 mt-1" value={v} onChange={e => on(Number(e.target.value))} /></label>
  );
  const save = async () => {
    setBusy(true); setMsg('');
    const r = (await saveProduct({ id: p.id, name_mn: p.name_mn, name_en: p.name_en, price_mnt: p.price_mnt, model_url: p.model_url ?? '', colors, qr_area: p.qr_area, text_area: p.text_area, active: p.active })) as { error?: string };
    setBusy(false); setMsg(r.error ?? 'Saved');
  };
  const upload = async (file: File) => {
    setBusy(true); setMsg('Uploading…');
    const u = (await modelUploadUrl(p.id, file.name)) as { error?: string; signedUrl?: string; publicUrl?: string };
    if (u.error || !u.signedUrl) { setBusy(false); setMsg(u.error ?? 'Upload failed'); return; }
    const ext = file.name.split('.').pop()?.toLowerCase();
    const ok = await uploadSigned(u.signedUrl!, new Blob([file], { type: ext === 'glb' ? 'model/gltf-binary' : 'application/octet-stream' }));
    setBusy(false);
    if (!ok) { setMsg('Upload failed. Files up to 50 MB.'); return; }
    setP({ ...p, model_url: u.publicUrl! });
    setMsg('Uploaded. Check the preview, set the QR and names areas, then Save.');
  };
  return (
    <section className="card p-4 grid gap-4 lg:grid-cols-[1fr_380px]">
      <div className="grid gap-3 content-start">
        <div className="grid grid-cols-2 gap-3">
          <label className="text-small">Name МН<input className="field h-11 mt-1" value={p.name_mn} onChange={e => setP({ ...p, name_mn: e.target.value })} /></label>
          <label className="text-small">Name EN<input className="field h-11 mt-1" value={p.name_en} onChange={e => setP({ ...p, name_en: e.target.value })} /></label>
          <label className="text-small">Price (₮)<input type="number" min={0} className="field h-11 mt-1" value={p.price_mnt} onChange={e => setP({ ...p, price_mnt: Number(e.target.value) })} /></label>
          <label className="text-small flex items-center gap-2 mt-6"><input type="checkbox" checked={p.active} onChange={e => setP({ ...p, active: e.target.checked })} /> Active</label>
        </div>
        <label className="text-small">Model URL (.glb or .fbx; empty = placeholder plaque)
          <input className="field h-11 mt-1" value={p.model_url ?? ''} placeholder="/models/keepsake/plaque.glb" onChange={e => setP({ ...p, model_url: e.target.value || null })} /></label>
        <label className="btn-secondary h-11 w-fit cursor-pointer">Upload model file
          <input type="file" accept=".glb,.fbx" className="sr-only" disabled={busy} onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) upload(f); }} /></label>
        <fieldset className="grid grid-cols-4 gap-2"><legend className="text-small font-semibold">QR area (model units, facing +Z)</legend>
          {num('x', p.qr_area.x, v => setQ('x', v))}{num('y', p.qr_area.y, v => setQ('y', v))}{num('z', p.qr_area.z, v => setQ('z', v))}{num('size', p.qr_area.size, v => setQ('size', v))}
        </fieldset>
        <fieldset className="grid grid-cols-5 gap-2"><legend className="text-small font-semibold">Names area</legend>
          {num('x', p.text_area.x, v => setT('x', v))}{num('y', p.text_area.y, v => setT('y', v))}{num('z', p.text_area.z, v => setT('z', v))}{num('width', p.text_area.width, v => setT('width', v))}{num('height', p.text_area.height, v => setT('height', v))}
        </fieldset>
        <label className="text-small">Colours (JSON)<textarea className="field-area mt-1 min-h-[140px] font-mono text-caption" value={colors} onChange={e => setColors(e.target.value)} /></label>
        <div className="flex items-center gap-3"><button type="button" className="btn-primary h-11" disabled={busy} onClick={save}>Save</button><p className="text-small" role="status">{msg}</p></div>
      </div>
      <div>
        <Viewer modelUrl={p.model_url} colorHex={firstColor} names="Сансар ♥ Номин" qrUrl="https://hairt.vercel.app/q/Ab3dEf5gH7" qrArea={p.qr_area} textArea={p.text_area} height={420} label="Preview" />
        <p className="mt-2 text-caption text-muted">Sample QR and names. Drag to rotate.</p>
      </div>
    </section>
  );
}
