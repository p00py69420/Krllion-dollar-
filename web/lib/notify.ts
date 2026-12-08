import 'server-only';
import { logError } from './http';

/**
 * Notifications. Each channel is a Notifier; add SMS, Discord or another email provider by writing one more
 * and putting it in OWNER or CUSTOMER below. Sending never throws and never blocks an order: failures are logged.
 */
export type Note = { subject: string; text: string };
export interface Notifier {
  readonly name: string;
  /** True when its env vars are set. Unconfigured channels are skipped silently. */
  configured(): boolean;
  /** `to` is the customer's address for customer channels; owner channels ignore it. Throws on failure. */
  send(note: Note, to?: string): Promise<void>;
}

const TIMEOUT = 8000;

export const telegram: Notifier = {
  name: 'telegram',
  configured: () => !!(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID),
  async send(note) {
    const r = await fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, cache: 'no-store', signal: AbortSignal.timeout(TIMEOUT),
      body: JSON.stringify({ chat_id: process.env.TELEGRAM_CHAT_ID, text: note.text, disable_web_page_preview: true })
    });
    if (!r.ok) throw new Error(`telegram ${r.status}`);
  }
};

export const email: Notifier = {
  name: 'email',
  configured: () => !!(process.env.RESEND_API_KEY && process.env.EMAIL_FROM),
  async send(note, to) {
    if (!to) throw new Error('email: no address');
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST', cache: 'no-store', signal: AbortSignal.timeout(TIMEOUT),
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'content-type': 'application/json' },
      body: JSON.stringify({ from: process.env.EMAIL_FROM, to: [to], subject: note.subject, text: note.text })
    });
    if (!r.ok) throw new Error(`resend ${r.status}`);
  }
};

/** Channels that reach the shop owner, and channels that reach a customer. */
const OWNER: Notifier[] = [telegram];
const CUSTOMER: Notifier[] = [email];

/** Tell the owner on every configured channel. Returns which channels delivered. */
export async function notifyOwner(note: Note): Promise<string[]> {
  const live = OWNER.filter(n => n.configured());
  if (!live.length) { logError('notify owner', 'no owner channel configured (TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID)'); return []; }
  const res = await Promise.allSettled(live.map(n => n.send(note)));
  res.forEach((r, i) => { if (r.status === 'rejected') logError('notify owner', `${live[i].name}: ${String(r.reason)}`); });
  return live.filter((_, i) => res[i].status === 'fulfilled').map(n => n.name);
}

export type CustomerNotice = 'email_sent' | 'email_failed' | 'no_email';

/** Tell a customer. Today that is email only; the result is stored on the order and shown in admin. */
export async function notifyCustomer(contact: { email: string | null }, note: Note): Promise<CustomerNotice> {
  const channel = CUSTOMER.find(n => n.name === 'email' && n.configured());
  if (!contact.email || !channel) return 'no_email';
  try { await channel.send(note, contact.email); return 'email_sent'; }
  catch (e) { logError('notify customer', `${channel.name}: ${String(e)}`); return 'email_failed'; }
}
