import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { Header } from '@/components/shop/Header';
import { getUser } from '@/lib/supabase/server';
import { getLang } from '@/lib/lang';
import { t, money } from '@/lib/i18n';
import type { Template } from '@/lib/types';

export const metadata = { title: 'Admin', robots: { index: false } };
export const dynamic = 'force-dynamic';

/** Prices and limits live in the templates table. Only profiles with is_admin can change them (RLS enforces it too). */
export default async function Admin() {
  const { supabase, user } = await getUser();
  if (!user) redirect('/login?next=/admin');
  const d = t(await getLang());
  const { data: prof } = await supabase.from('profiles').select('is_admin').eq('id', user.id).maybeSingle();
  if (!prof?.is_admin) return (<><Header /><main className="mx-auto max-w-[720px] px-6 py-12"><p>{d.notAdmin}</p></main></>);
  const { data } = await supabase.from('templates').select('*').order('sort');
  const templates = (data ?? []) as Template[];

  async function update(formData: FormData) {
    'use server';
    const { supabase } = await getUser();
    const id = String(formData.get('id'));
    const num = (k: string) => Math.max(0, Math.round(Number(formData.get(k)) || 0));
    await supabase.from('templates').update({
      price_mnt: num('price_mnt'), max_chars: Math.max(1, num('max_chars')), max_moments: num('max_moments'),
      active: formData.get('active') === 'on', updated_at: new Date().toISOString()
    }).eq('id', id);
    revalidatePath('/admin');
    revalidatePath('/');
  }

  return (
    <>
      <Header />
      <main className="mx-auto max-w-[960px] px-6 py-10">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h1 className="text-display-xl font-bold">{d.adminTitle}</h1>
          <a href="/admin/orders" className="btn-primary">{d.ordersTitle}</a>
        </div>
        <ul className="mt-6 flex flex-col gap-4">
          {templates.map(tp => (
            <li key={tp.id} className="card p-5">
              <form action={update} className="grid items-end gap-4 sm:grid-cols-[1.2fr_1fr_1fr_1fr_auto_auto]">
                <input type="hidden" name="id" value={tp.id} />
                <div><p className="text-title font-semibold">{tp.name_mn} / {tp.name_en}</p><p className="text-caption text-muted">{money(tp.price_mnt)}</p></div>
                <Num name="price_mnt" label={d.price} value={tp.price_mnt} />
                <Num name="max_chars" label={d.maxChars} value={tp.max_chars} />
                <Num name="max_moments" label={d.maxMoments} value={tp.max_moments} />
                <label className="flex h-14 items-center gap-2 text-small"><input type="checkbox" name="active" defaultChecked={tp.active} className="h-5 w-5 accent-[#222]" />{d.active}</label>
                <button type="submit" className="btn-primary">{d.save}</button>
              </form>
            </li>
          ))}
        </ul>
      </main>
    </>
  );
}

function Num({ name, label, value }: { name: string; label: string; value: number }) {
  return (
    <div>
      <label htmlFor={name + value} className="label">{label}</label>
      <input id={name + value} name={name} type="number" min={0} step={1} defaultValue={value} className="field" />
    </div>
  );
}
