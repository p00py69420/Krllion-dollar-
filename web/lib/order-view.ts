import 'server-only';
import QRCode from 'qrcode';
import { db } from './server';
import { letterUrl } from './token';
import { letterTokenOf, orderBySecret } from './orders';
import { bankDetails } from './payments/bank';
import { templateById } from './view';

/** Everything the private order page shows. The letter link appears only once an admin has marked the order paid. */
export async function orderPage(secret: string) {
  const o = await orderBySecret(secret);
  if (!o) return null;
  const [tpl, { data: draft }, { data: reply }] = await Promise.all([
    templateById(o.template_id),
    db().from('drafts').select('content').eq('id', o.draft_id).maybeSingle(),
    db().from('replies').select('body, created_at').eq('order_id', o.id).maybeSingle()
  ]);
  const token = o.status === 'paid' ? letterTokenOf(o) : null;
  const link = token ? letterUrl(token) : null;
  const qr = link ? await QRCode.toDataURL(link, { margin: 1, width: 640, errorCorrectionLevel: 'M', color: { dark: '#2B2420', light: '#FFFFFF' } }) : null;
  const c = (draft?.content ?? {}) as { recipient?: string; lang?: string };
  return {
    code: o.code, status: o.status, amount: o.amount_mnt, expiresAt: o.expires_at, rejectReason: o.reject_reason,
    draftId: o.draft_id, templateName: tpl ? { mn: tpl.name_mn, en: tpl.name_en } : null,
    recipient: c.recipient ?? '', letterLang: c.lang === 'en' ? 'en' : 'mn',
    bank: bankDetails(), link, qr, opened: !!o.opened_at, reply: reply?.body ?? null
  };
}
export type OrderPageData = NonNullable<Awaited<ReturnType<typeof orderPage>>>;
