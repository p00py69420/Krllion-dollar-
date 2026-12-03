import 'server-only';
import { randomInt } from 'crypto';
import type { PaymentProvider } from './provider';

/**
 * Manual bank transfer. The customer transfers an exact, unique amount with the order code in the description;
 * an admin confirms it in /admin/orders. verifyPayment never says yes on its own.
 */
export const bankProvider: PaymentProvider = {
  name: 'bank',
  kind: 'manual',
  async createPayment({ orderId }) {
    return { providerRef: 'bank-' + orderId, data: {} };
  },
  async verifyPayment() {
    return false;
  }
};

export const BANK_HOURS = 48;
export const newOrderCode = () => 'HT-' + String(randomInt(1000, 10000));
/** Base price plus 1–99₮, so each open transfer has its own amount. */
export const uniqueAmount = (base: number) => base + randomInt(1, 100);

export function bankDetails() {
  const name = process.env.BANK_NAME, account = process.env.BANK_ACCOUNT_NUMBER, holder = process.env.BANK_ACCOUNT_HOLDER;
  return name && account && holder ? { name, account, holder } : null;
}
export const messengerUrl = () => {
  const u = process.env.MESSENGER_URL || '';
  return /^https:\/\/(m\.me|www\.messenger\.com)\//.test(u) ? u : null;
};
