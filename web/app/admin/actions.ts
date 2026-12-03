'use server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { checkPassword, endSession, isAdmin, startSession } from '@/lib/admin-auth';
import { clientIp, db, rateLimit } from '@/lib/server';
import { markPaid, rejectOrder, regenerateLink, revokeLink } from '@/lib/orders';
import { sendEmail } from '@/lib/notify';
import { siteUrl } from '@/lib/token';

/* Only these server actions can change an order's payment status. Each checks the admin session first. */
async function guard() { if (!(await isAdmin())) redirect('/admin'); }

export async function login(_: unknown, fd: FormData) {
  const rl = await rateLimit('admin-login', await clientIp(), 5, 15);
  if (!rl.ok) return { error: 'rate' };
  if (!(await checkPassword(String(fd.get('password') || '')))) { await rl.fail(); return { error: 'wrong' }; }
  await startSession();
  redirect('/admin');
}
export async function logout() { await endSession(); redirect('/admin'); }

export async function markPaidAction(fd: FormData) {
  await guard();
  const id = String(fd.get('id'));
  if (await markPaid(id)) {
    const { data } = await db().from('orders').select('email, code').eq('id', id).maybeSingle();
    if (data?.email) await sendEmail(data.email, `Хайрт ${data.code}`, `Таны захидал бэлэн боллоо / Your letter is ready.\nЗахиалгын хуудсаа нээнэ үү / Open your order page, or find it at ${siteUrl()}/find with code ${data.code}.`);
  }
  revalidatePath('/admin');
}
export async function rejectAction(fd: FormData) {
  await guard();
  await rejectOrder(String(fd.get('id')), String(fd.get('reason') || '').trim() || '—');
  revalidatePath('/admin');
}
export async function regenerateAction(fd: FormData) { await guard(); await regenerateLink(String(fd.get('id'))); revalidatePath('/admin'); }
export async function revokeAction(fd: FormData) { await guard(); await revokeLink(String(fd.get('id'))); revalidatePath('/admin'); }

export async function saveTemplate(fd: FormData) {
  await guard();
  const n = (k: string, lo: number, hi: number) => Math.min(hi, Math.max(lo, Math.round(Number(fd.get(k)) || 0)));
  await db().from('templates').update({
    price_mnt: n('price_mnt', 1000, 10_000_000), max_chars: n('max_chars', 50, 20000), max_moments: n('max_moments', 0, 12),
    name_mn: String(fd.get('name_mn') || '').slice(0, 60), name_en: String(fd.get('name_en') || '').slice(0, 60),
    tagline_mn: String(fd.get('tagline_mn') || '').slice(0, 160), tagline_en: String(fd.get('tagline_en') || '').slice(0, 160),
    active: fd.get('active') === 'on'
  }).eq('id', String(fd.get('id')));
  revalidatePath('/admin/templates');
}
