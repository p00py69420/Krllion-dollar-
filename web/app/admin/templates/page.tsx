import Link from 'next/link';
import { redirect } from 'next/navigation';
import { isAdmin } from '@/lib/admin-auth';
import { listTemplates } from '@/lib/server';
import { dict } from '@/lib/i18n';
import { saveTemplate } from '../actions';

export const dynamic = 'force-dynamic';
const d = dict.mn;

export default async function AdminTemplates() {
  if (!(await isAdmin())) redirect('/admin');
  const list = await listTemplates(true);
  return (
    <main className="mx-auto max-w-[900px] px-4 py-10">
      <Link href="/admin" className="btn-text">← {d.ordersTitle}</Link>
      <h1 className="mt-2 text-display-lg font-semibold">{d.templatesTitle}</h1>
      <div className="mt-6 grid gap-4">
        {list.map(tp => (
          <form key={tp.id} action={saveTemplate} className="card p-4 grid gap-3 sm:grid-cols-2">
            <input type="hidden" name="id" value={tp.id} />
            <p className="sm:col-span-2 text-title font-semibold">{tp.slug}</p>
            <label className="text-small">Name МН<input name="name_mn" className="field h-11 mt-1" defaultValue={tp.name_mn} /></label>
            <label className="text-small">Name EN<input name="name_en" className="field h-11 mt-1" defaultValue={tp.name_en} /></label>
            <label className="text-small">Tagline МН<input name="tagline_mn" className="field h-11 mt-1" defaultValue={tp.tagline_mn} /></label>
            <label className="text-small">Tagline EN<input name="tagline_en" className="field h-11 mt-1" defaultValue={tp.tagline_en} /></label>
            <label className="text-small">{d.price}<input name="price_mnt" type="number" className="field h-11 mt-1" defaultValue={tp.price_mnt} /></label>
            <label className="text-small">{d.maxChars}<input name="max_chars" type="number" className="field h-11 mt-1" defaultValue={tp.max_chars} /></label>
            <label className="text-small">{d.maxMoments}<input name="max_moments" type="number" className="field h-11 mt-1" defaultValue={tp.max_moments} /></label>
            <label className="text-small flex items-center gap-2 mt-6"><input name="active" type="checkbox" defaultChecked={tp.active} /> {d.active}</label>
            <button className="btn-primary sm:col-span-2 h-11">Save</button>
          </form>
        ))}
      </div>
    </main>
  );
}
