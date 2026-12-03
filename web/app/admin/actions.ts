'use server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { checkPassword, endSession, isAdmin, startSession } from '@/lib/admin-auth';
import { clientIp, db, rateLimit } from '@/lib/server';
import { markPaid, rejectOrder, regenerateLink, revokeLink, setKeepsakeStatus } from '@/lib/orders';
import { KEEPSAKE_STEPS, qrAreaOf, textAreaOf, type KeepsakeStatus } from '@/lib/keepsake-shared';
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

/* ---------- keepsake ---------- */

export async function keepsakeStatusAction(fd: FormData) {
  await guard();
  const s = String(fd.get('status')) as KeepsakeStatus;
  if (KEEPSAKE_STEPS.includes(s)) await setKeepsakeStatus(String(fd.get('id')), s);
  revalidatePath('/admin/production');
}
/** Turn a printed QR's short link on or off, separately from the letter link. */
export async function shortLinkAction(fd: FormData) {
  await guard();
  await db().from('drafts').update({ short_active: fd.get('active') === 'on' }).eq('id', String(fd.get('draft')));
  revalidatePath('/admin/production');
}
export async function saveDeliveryPrice(fd: FormData) {
  await guard();
  const v = Math.max(0, Math.min(1_000_000, Math.round(Number(fd.get('delivery_price_mnt')) || 0)));
  await db().from('settings').upsert({ key: 'delivery_price_mnt', value: v, updated_at: new Date().toISOString() });
  revalidatePath('/admin/keepsakes');
}
export async function saveProduct(input: { id: string; name_mn: string; name_en: string; price_mnt: number; model_url: string; colors: string; qr_area: unknown; text_area: unknown; active: boolean }) {
  await guard();
  let colors: unknown;
  try { colors = JSON.parse(input.colors); } catch { return { error: 'Colours must be valid JSON.' }; }
  if (!Array.isArray(colors) || !colors.every(c => c && typeof c.id === 'string' && /^#[0-9a-f]{6}$/i.test(c.hex) && c.name_mn && c.name_en)) return { error: 'Each colour needs id, name_mn, name_en and a #RRGGBB hex.' };
  const url = input.model_url.trim();
  if (url && !/^(https:\/\/|\/models\/keepsake\/).+\.(glb|fbx)(\?.*)?$/i.test(url)) return { error: 'Model URL must end in .glb or .fbx (https://… or /models/keepsake/…).' };
  const { error } = await db().from('keepsake_products').update({
    name_mn: input.name_mn.slice(0, 80) || 'Дурсгал', name_en: input.name_en.slice(0, 80) || 'Keepsake',
    price_mnt: Math.max(0, Math.min(10_000_000, Math.round(input.price_mnt) || 0)), model_url: url || null,
    colors, qr_area: qrAreaOf(input.qr_area), text_area: textAreaOf(input.text_area), active: !!input.active
  }).eq('id', input.id);
  revalidatePath('/admin/keepsakes');
  return error ? { error: error.message } : { ok: true };
}
/** Signed upload into the public `models` bucket; returns the URL to store as model_url. */
export async function modelUploadUrl(productId: string, fileName: string) {
  await guard();
  const ext = (fileName.split('.').pop() || '').toLowerCase();
  if (ext !== 'glb' && ext !== 'fbx') return { error: 'Only .glb or .fbx files.' };
  const path = `keepsake/${productId}/${Date.now()}.${ext}`;
  const { data, error } = await db().storage.from('models').createSignedUploadUrl(path);
  if (error || !data) return { error: error?.message ?? 'Upload failed' };
  return { signedUrl: data.signedUrl, publicUrl: db().storage.from('models').getPublicUrl(path).data.publicUrl };
}
