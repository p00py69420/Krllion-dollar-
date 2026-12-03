import 'server-only';
import type { PaymentProvider } from './provider';

/* QPay merchant API v2. Needs QPAY_USERNAME, QPAY_PASSWORD, QPAY_INVOICE_CODE from QPay.
   Sandbox: set QPAY_BASE_URL=https://merchant-sandbox.qpay.mn */
const base = () => (process.env.QPAY_BASE_URL || 'https://merchant.qpay.mn').replace(/\/$/, '');
let cached: { token: string; until: number } | null = null;

async function token() {
  if (cached && cached.until > Date.now() + 60_000) return cached.token;
  const basic = Buffer.from(`${process.env.QPAY_USERNAME}:${process.env.QPAY_PASSWORD}`).toString('base64');
  const r = await fetch(`${base()}/v2/auth/token`, { method: 'POST', headers: { Authorization: `Basic ${basic}` }, cache: 'no-store' });
  if (!r.ok) throw new Error(`QPay auth failed (${r.status})`);
  const j = await r.json() as { access_token: string; expires_in?: number };
  cached = { token: j.access_token, until: Date.now() + Math.min((j.expires_in ?? 3600) * 1000, 3600_000) };
  return cached.token;
}

async function call<T>(path: string, body: unknown): Promise<T> {
  const r = await fetch(`${base()}${path}`, {
    method: 'POST', cache: 'no-store',
    headers: { Authorization: `Bearer ${await token()}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!r.ok) throw new Error(`QPay ${path} failed (${r.status})`);
  return r.json() as Promise<T>;
}

export const qpayProvider: PaymentProvider = {
  name: 'qpay',
  kind: 'auto',
  async createPayment({ orderId, amount, description, callbackUrl }) {
    const inv = await call<{ invoice_id: string; qr_text: string; qr_image: string; urls?: { name: string; logo?: string; link: string }[] }>('/v2/invoice', {
      invoice_code: process.env.QPAY_INVOICE_CODE,
      sender_invoice_no: orderId,
      invoice_receiver_code: 'terminal',
      invoice_description: description.slice(0, 255),
      amount,
      callback_url: callbackUrl
    });
    return { providerRef: inv.invoice_id, data: { qrImage: inv.qr_image, qrText: inv.qr_text, links: inv.urls ?? [] } };
  },
  async verifyPayment({ providerRef, amount }) {
    if (!providerRef) return false;
    const res = await call<{ count: number; paid_amount?: number; rows?: { payment_status: string; payment_amount?: string | number }[] }>('/v2/payment/check', {
      object_type: 'INVOICE', object_id: providerRef, offset: { page_number: 1, page_limit: 100 }
    });
    const paid = (res.rows ?? []).filter(r => r.payment_status === 'PAID').reduce((s, r) => s + Number(r.payment_amount ?? 0), 0);
    return Math.max(paid, Number(res.paid_amount ?? 0)) >= amount;
  }
};
