'use server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { checkPassword, endSession, isAdmin, startSession } from '@/lib/admin-auth';
import { clientIp, db, rateLimit } from '@/lib/server';
import { markPaid, rejectOrder, regenerateLink, revokeLink, setKeepsakeStatus, type ConfirmResult } from '@/lib/orders';
import type { CustomerNotice } from '@/lib/notify';
import { importStatement, openOrders, pendingClassified, saveMapping } from '@/lib/payments/admin';
import { saveSettings } from '@/lib/shop';
import { logError } from '@/lib/http';
import {
  AdminLogin, ColumnMapping, ConfirmForm, DismissForm, StatementImport, KeepsakeStatusForm, ModelUpload, OrderId, ProductInput, RejectForm, ShortLinkForm, CutoffList, SettingsForm, parseForm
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

/* ---------- Payment status: the only code paths that confirm or reject an order ---------- */

export type PayState = { ok: boolean; msg: string; notice?: CustomerNotice } | null;
const who = async () => `admin ${await clientIp()}`;
const CONFIRM_MSG: Record<ConfirmResult, string> = {
  ok: 'Төлөгдсөн гэж тэмдэглэлээ ✓', order_not_open: 'Захиалга нээлттэй биш (аль хэдийн төлөгдсөн, цуцлагдсан эсвэл хугацаа дууссан).',
  txn_used: 'Энэ гүйлгээ өөр захиалгад ашиглагдсан.', txn_missing: 'Гүйлгээ олдсонгүй.', failed: 'Алдаа гарлаа. Дахин оролдоно уу.'
};
function refresh() { revalidatePath('/admin', 'layout'); }

/** Mark paid, from the order list, the search box or a bank transfer row (txnKey). */
export async function confirmAction(_: PayState, fd: FormData): Promise<PayState> {
  await guard();
  const f = parseForm(fd, ConfirmForm);
  if (!f) return { ok: false, msg: 'Буруу хүсэлт.' };
  const r = await markPaid(f.id, await who(), f.txnKey || null);
  refresh();
  return { ok: r.result === 'ok', msg: CONFIRM_MSG[r.result], notice: r.notice };
}

/** "Confirm all ✅": every transfer whose code and amount both match. Recomputed here; the page's list is not trusted. */
export async function confirmAllReadyAction(): Promise<PayState> {
  await guard();
  const by = await who();
  const ready = (await pendingClassified(await openOrders())).filter(t => t.kind === 'ready' && t.orderId);
  let done = 0, failed = 0;
  for (const t of ready) {
    if ((await markPaid(t.orderId!, by, t.key)).result === 'ok') done++; else failed++;
  }
  refresh();
  return { ok: failed === 0, msg: `${done} баталгаажлаа${failed ? `, ${failed} алдаатай` : ''}.` };
}

export async function rejectAction(_: PayState, fd: FormData): Promise<PayState> {
  await guard();
  const f = parseForm(fd, RejectForm);
  if (!f) return { ok: false, msg: 'Буруу хүсэлт.' };
  const r = await rejectOrder(f.id, f.reason || '—', await who());
  refresh();
  return r.ok ? { ok: true, msg: 'Цуцаллаа.', notice: r.notice } : { ok: false, msg: CONFIRM_MSG.order_not_open };
}

/** A transfer that isn't an order payment: hide it from the list (kept in the database). */
export async function dismissTxnAction(fd: FormData) {
  await guard();
  const f = parseForm(fd, DismissForm);
  if (f) await db().from('bank_transactions').update({ dismissed_at: new Date().toISOString(), dismissed_by: await who() }).eq('txn_key', f.txnKey).is('order_id', null);
  refresh();
}

/** Bank statement rows, already parsed and mapped in the browser. */
export async function importStatementAction(rows: unknown): Promise<{ ok: boolean; msg: string }> {
  await guard();
  const p = StatementImport.safeParse(rows);
  if (!p.success) return { ok: false, msg: 'Мөрүүдийг уншиж чадсангүй (дүн, утга баганаа шалгана уу).' };
  try {
    const r = await importStatement(p.data.map(x => ({ ref: x.ref, date: x.date, amount: x.amount, description: x.description })));
    refresh();
    return { ok: true, msg: `${r.added} шинэ гүйлгээ нэмэгдлээ, ${r.duplicates} нь өмнө нь орсон байсан.` };
  } catch (e) { logError('statement import', e); return { ok: false, msg: 'Хадгалж чадсангүй.' }; }
}

export async function saveMappingAction(m: unknown) {
  await guard();
  const p = ColumnMapping.safeParse(m);
  if (p.success) await saveMapping(p.data);
}

export async function regenerateAction(fd: FormData) { await guard(); const f = parseForm(fd, OrderId); if (f) await regenerateLink(f.id); revalidatePath('/admin'); }
export async function revokeAction(fd: FormData) { await guard(); const f = parseForm(fd, OrderId); if (f) await revokeLink(f.id); revalidatePath('/admin'); }

/* ---------- shop settings: prices, printer capacity, holiday cut-offs ---------- */

export type SettingsState = { ok: boolean; msg: string } | null;
export async function saveSettingsAction(_: SettingsState, fd: FormData): Promise<SettingsState> {
  await guard();
  const f = parseForm(fd, SettingsForm);
  if (!f) return { ok: false, msg: 'Утгуудаа шалгана уу (үнэ ба тоо зөвхөн тоогоор).' };
  let raw: unknown;
  try { raw = JSON.parse(f.cutoffs || '[]'); } catch { return { ok: false, msg: 'Баярын огноонуудыг уншиж чадсангүй.' }; }
  const cut = CutoffList.safeParse(raw);
  if (!cut.success) return { ok: false, msg: 'Баярын огноо YYYY-MM-DD хэлбэртэй байх ёстой.' };
  await saveSettings({
    keepsakePrice: f.keepsakePrice, digitalEnabled: f.digitalEnabled === 'on', digitalPrice: f.digitalPrice,
    deliveryPrice: f.deliveryPrice, dailyLimit: f.dailyLimit, productionDays: f.productionDays, cutoffs: cut.data
  });
  revalidatePath('/', 'layout');
  return { ok: true, msg: 'Хадгаллаа ✓' };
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
