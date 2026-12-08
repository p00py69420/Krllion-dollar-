'use client';
import { useActionState, useState } from 'react';
import type { Cutoff, ShopSettings } from '@/lib/shop';
import { saveSettingsAction } from '../actions';

/** Prices (empty = not for sale, hidden from customers), printer capacity and holiday order-by dates. */
export function SettingsForm({ s }: { s: ShopSettings }) {
  const [state, action, pending] = useActionState(saveSettingsAction, null);
  const [cutoffs, setCutoffs] = useState<Cutoff[]>(s.cutoffs);
  const set = (i: number, p: Partial<Cutoff>) => setCutoffs(cutoffs.map((c, k) => (k === i ? { ...c, ...p } : c)));
  return (
    <form action={action} className="grid gap-6">
      <section className="card p-5 grid gap-4" aria-labelledby="pr">
        <h2 id="pr" className="text-title font-semibold">Үнэ</h2>
        <label className="text-small">«Дурсгал + захидал» үнэ (₮). Хоосон бол харилцагчдад харагдахгүй.
          <input name="keepsakePrice" type="number" min={0} inputMode="numeric" className="field mt-1" defaultValue={s.keepsakePrice ?? ''} placeholder="49900" />
        </label>
        <label className="text-small">Улаанбаатар хотод хүргэх үнэ (₮)
          <input name="deliveryPrice" type="number" min={0} inputMode="numeric" className="field mt-1" defaultValue={s.deliveryPrice} />
        </label>
        <label className="flex items-center gap-3 text-small"><input name="digitalEnabled" type="checkbox" className="h-5 w-5" defaultChecked={s.digitalEnabled} /> «Зөвхөн дижитал захидал» сонголтыг харуулах (гадаадад байгаа хүмүүст)</label>
        <label className="text-small">Дижитал захидлын үнэ (₮)
          <input name="digitalPrice" type="number" min={0} inputMode="numeric" className="field mt-1" defaultValue={s.digitalPrice ?? ''} />
        </label>
      </section>

      <section className="card p-5 grid gap-4" aria-labelledby="pd">
        <h2 id="pd" className="text-title font-semibold">Үйлдвэрлэл (нэг принтер)</h2>
        <label className="text-small">Өдөрт эхлүүлэх шинэ дурсгалын дээд тоо
          <input name="dailyLimit" type="number" min={1} max={500} className="field mt-1" defaultValue={s.dailyLimit} />
        </label>
        <label className="text-small">Хэвлэж эхэлснээс бэлэн болох хүртэл (өдөр)
          <input name="productionDays" type="number" min={0} max={60} className="field mt-1" defaultValue={s.productionDays} />
        </label>
      </section>

      <section className="card p-5 grid gap-4" aria-labelledby="hc">
        <h2 id="hc" className="text-title font-semibold">Баярын захиалгын эцсийн өдөр</h2>
        <p className="text-caption text-muted">Энэ өдрөөс 3 долоо хоногийн өмнөөс дэлгүүр болон захиалгын хуудсанд зурвас гарна.</p>
        {cutoffs.map((c, i) => (
          <div key={i} className="grid gap-2 rounded-btn border border-hairline p-3">
            <label className="text-small">Захиалах эцсийн өдөр<input type="date" className="field mt-1" value={c.orderBy} onChange={e => set(i, { orderBy: e.target.value })} /></label>
            <label className="text-small">Зурвас (MN)<input className="field mt-1" value={c.banner_mn} maxLength={200} onChange={e => set(i, { banner_mn: e.target.value })} placeholder="Шинэ жилээр хүргүүлэх бол 12.27-ноос өмнө захиалаарай." /></label>
            <label className="text-small">Banner (EN)<input className="field mt-1" value={c.banner_en} maxLength={200} onChange={e => set(i, { banner_en: e.target.value })} placeholder="For New Year delivery, order before Dec 27." /></label>
            <button type="button" className="btn-text text-small w-fit text-error" onClick={() => setCutoffs(cutoffs.filter((_, k) => k !== i))}>Устгах</button>
          </div>
        ))}
        <button type="button" className="btn-secondary w-fit" onClick={() => setCutoffs([...cutoffs, { orderBy: '', banner_mn: '', banner_en: '' }])}>Баяр нэмэх</button>
        <input type="hidden" name="cutoffs" value={JSON.stringify(cutoffs.filter(c => c.orderBy))} />
      </section>

      <div className="flex items-center gap-3">
        <button className="btn-primary h-12" disabled={pending}>{pending ? 'Хадгалж байна…' : 'Хадгалах'}</button>
        {state && <p role="status" className={`text-small ${state.ok ? '' : 'text-error'}`}>{state.msg}</p>}
      </div>
    </form>
  );
}
