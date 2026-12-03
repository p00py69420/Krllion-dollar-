import 'server-only';

/** Telegram message to the shop owner. Silent no-op when the bot isn't configured. */
export async function notifyOwner(text: string) {
  const token = process.env.TELEGRAM_BOT_TOKEN, chat = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chat) return false;
  try {
    const r = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, cache: 'no-store',
      body: JSON.stringify({ chat_id: chat, text, disable_web_page_preview: true })
    });
    return r.ok;
  } catch { return false; }
}

/** Transactional email through Resend. Silent no-op when not configured. */
export async function sendEmail(to: string, subject: string, text: string) {
  const key = process.env.RESEND_API_KEY, from = process.env.EMAIL_FROM;
  if (!key || !from || !to) return false;
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST', cache: 'no-store',
      headers: { Authorization: `Bearer ${key}`, 'content-type': 'application/json' },
      body: JSON.stringify({ from, to: [to], subject, text })
    });
    return r.ok;
  } catch { return false; }
}
