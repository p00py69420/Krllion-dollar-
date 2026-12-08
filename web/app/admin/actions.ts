'use server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { checkPassword, endSession, isAdmin, startSession } from '@/lib/admin-auth';
import { clientIp, db, rateLimit } from '@/lib/server';
import { markPaid, rejectOrder, regenerateLink, revokeLink, setKeepsakeStatus } from '@/lib/orders';
import { sendEmail } from '@/lib/notify';
import { siteUrl } from '@/lib/token';
import { logError } from '@/lib/http';
import {
  AdminLogin, DeliveryPriceForm, KeepsakeStatusForm, ModelUpload, OrderId, ProductInput, RejectForm, ShortLinkForm, TemplateForm, parseForm
} from '@/lib/validation';

/* Only these server actions can change an order's payment status. Each checks the admin session first,
   then validates its input; anything malformed is ignored. */
async function guard() { if (!(await isAdmin())) redirect('/admin'); }

export async function login(_: unknown, fd: FormData) {
  // 5 tries per 15 minutes per address, and 50 per hour from everywhere together.
  const [rl, all] = await Promise.all([rateLimit('admin-login', await clientIp(), 5, 15), rateLimit('admin-login-all', '*', 50, 60)]);
  if (!rl.ok || !all.ok) return { error: 'rate' };
  const f = parseForm(fd, AdminLogin);
  if (!f || !(await checkPassword(f.password))) {
    await Promise.all([rl.fail(), all.fail()]);
    logError('admin login', 'failed attempt');
    return { error: 'wrong' };
  }
  await startSession();
  redirect('/admin');
}
export async function logout() { await endSession(); redirect('/admin'); }

export async function markPaidAction(fd: FormData) {
  await guard();
  const f = parseForm(fd, OrderId);
  if (!f) return;
  if (await markPaid(f.id)) {
    const { data } = await db().from('orders').select('email, code').eq('id', f.id).maybeSingle();
    if (data?.email) await sendEmail(data.email, `Хайрт ${data.code}`, `Таны захидал бэлэн боллоо / Your letter is ready.\nЗахиалгын хуудсаа нээнэ үү / Open your order page, or find it at ${siteUrl()}/find with code ${data.code}.`);
  }
  revalidatePath('/admin');
}
export async function rejectAction(fd: FormData) {
  await guard();
  const f = parseForm(fd, RejectForm);
  if (f) await rejectOrder(f.id, f.reason || '—');
  revalidatePath('/admin');
}
export async function regenerateAction(fd: FormData) { await guard(); const f = parseForm(fd, OrderId); if (f) await regenerateLink(f.id); revalidatePath('/admin'); }
export async function revokeAction(fd: FormData) { await guard(); const f = parseForm(fd, OrderId); if (f) await revokeLink(f.id); revalidatePath('/admin'); }

export async function saveTemplate(fd: FormData) {
  await guard();
  const f = parseForm(fd, TemplateForm);
  if (!f) return;
  await db().from('templates').update({
    price_mnt: f.price_mnt, max_chars: f.max_chars, max_moments: f.max_moments,
    name_mn: f.name_mn, name_en: f.name_en, tagline_mn: f.tagline_mn, tagline_en: f.tagline_en, active: f.active === 'on'
  }).eq('id', f.id);
  revalidatePath('/admin/templates');
}

/* ---------- keepsake ---------- */

export async function keepsakeStatusAction(fd: FormData) {
  await guard();
  const f = parseForm(fd, KeepsakeStatusForm);
  if (f) await setKeepsakeStatus(f.id, f.status);
  revalidatePath('/admin/production');
}
/** Turn a printed QR's short link on or off, separately from the letter link. */
export async function shortLinkAction(fd: FormData) {
  await guard();
  const f = parseForm(fd, ShortLinkForm);
  if (f) await db().from('drafts').update({ short_active: f.active === 'on' }).eq('id', f.draft);
  revalidatePath('/admin/production');
}
export async function saveDeliveryPrice(fd: FormData) {
  await guard();
  const f = parseForm(fd, DeliveryPriceForm);
  if (f) await db().from('settings').upsert({ key: 'delivery_price_mnt', value: f.delivery_price_mnt, updated_at: new Date().toISOString() });
  revalidatePath('/admin/keepsakes');
}
export async function saveProduct(input: unknown) {
  await guard();
  const r = ProductInput.safeParse(input);
  if (!r.success) {
    const where = r.error.issues[0]?.path[0];
    return { error: where === 'colors' ? 'Colours must be JSON: each needs id, name_mn, name_en and a #RRGGBB hex.' : where === 'model_url' ? 'Model URL must end in .glb or .fbx (https://… or /models/keepsake/…).' : `Check the ${String(where ?? 'form')} field.` };
  }
  const p = r.data;
  const { error } = await db().from('keepsake_products').update({
    name_mn: p.name_mn, name_en: p.name_en, price_mnt: p.price_mnt, model_url: p.model_url || null,
    colors: p.colors, qr_area: p.qr_area, text_area: p.text_area, active: p.active
  }).eq('id', p.id);
  revalidatePath('/admin/keepsakes');
  if (error) { logError('save product', error); return { error: 'Could not save. Try again.' }; }
  return { ok: true };
}
/** Signed upload into the public `models` bucket; returns the URL to store as model_url. */
export async function modelUploadUrl(productId: string, fileName: string) {
  await guard();
  const r = ModelUpload.safeParse({ productId, fileName });
  if (!r.success) return { error: 'Only .glb or .fbx files.' };
  const ext = r.data.fileName.split('.').pop()!.toLowerCase();
  const path = `keepsake/${r.data.productId}/${Date.now()}.${ext}`;
  const { data, error } = await db().storage.from('models').createSignedUploadUrl(path);
  if (error || !data) { logError('model upload', error); return { error: 'Upload failed' }; }
  return { signedUrl: data.signedUrl, publicUrl: db().storage.from('models').getPublicUrl(path).data.publicUrl };
}
