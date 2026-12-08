import { redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { isAdmin } from '@/lib/admin-auth';
import { getSettings, nextSlot } from '@/lib/shop';
import { shortDate } from '@/lib/product';
import { SettingsForm } from './SettingsForm';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Settings' };

export default async function AdminSettings() {
  if (!(await isAdmin())) redirect('/admin');
  const s = await getSettings();
  const slot = await nextSlot(s);
  return (
    <main className="mx-auto max-w-[720px] px-4 py-8 grid gap-6">
      <div>
        <h1 className="text-display-lg font-semibold">Үнэ ба үйлдвэрлэл</h1>
        <p className="text-small text-muted">Одоо захиалбал хэвлэж эхлэх: {shortDate(slot.productionDay)} · бэлэн болох: {shortDate(slot.readyOn)}</p>
      </div>
      <SettingsForm s={s} />
    </main>
  );
}
