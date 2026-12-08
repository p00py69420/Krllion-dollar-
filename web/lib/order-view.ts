import 'server-only';
import QRCode from 'qrcode';
import { db } from './server';
import { letterUrl } from './token';
import { letterTokenOf, orderBySecret } from './orders';
import { bankDetails } from './payments/bank';
import { messengerUrl } from './env';
import { dict } from './i18n';
import { ensureShortId, shortUrl } from './keepsake';

/** Everything the private order page shows. The letter link appears only once an admin has marked the order paid. */
export async function orderPage(secret: string) {
  const o = await orderBySecret(secret);
  if (!o) return null;
  const [{ data: draft }, { data: reply }] = await Promise.all([
    db().from('drafts').select('content').eq('id', o.draft_id).maybeSingle(),
    db().from('replies').select('body, created_at').eq('order_id', o.id).maybeSingle()
  ]);
  const token = o.status === 'paid' ? letterTokenOf(o) : null;
  const fullLink = token ? letterUrl(token) : null;
  // The QR and the shared link use the permanent short link, so printed cards survive a link renewal.
  const link = fullLink ? shortUrl(await ensureShortId(o.draft_id)) : null;
  const qr = link ? await QRCode.toDataURL(link, { margin: 4, width: 720, errorCorrectionLevel: 'H', color: { dark: '#2B2420', light: '#FFFFFF' } }) : null;
  const c = (draft?.content ?? {}) as { recipient?: string; lang?: string };
  return {
    code: o.code, paymentCode: o.payment_code ?? o.code, status: o.status, messenger: messengerUrl(), amount: o.amount_mnt, expiresAt: o.expires_at, rejectReason: o.reject_reason,
    draftId: o.draft_id, templateName: o.keepsake ? { mn: dict.mn.productName, en: dict.en.productName } : { mn: dict.mn.kindDigital, en: dict.en.kindDigital }, readyOn: o.ready_on,
    recipient: c.recipient ?? '', letterLang: c.lang === 'en' ? 'en' : 'mn',
    bank: bankDetails(), link, qr, opened: !!o.opened_at, reply: reply?.body ?? null,
    letterMnt: o.base_amount_mnt - o.keepsake_mnt - o.delivery_mnt, keepsakeMnt: o.keepsake_mnt, deliveryMnt: o.delivery_mnt,
    keepsake: o.keepsake ? { names: o.keepsake.names, product: o.keepsake.product, color: o.keepsake.color ?? null, delivery: o.keepsake.delivery } : null,
    keepsakeStatus: o.keepsake_status
  };
}
export type OrderPageData = NonNullable<Awaited<ReturnType<typeof orderPage>>>;
