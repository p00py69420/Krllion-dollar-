import 'server-only';
import { randomInt } from 'crypto';
import type { PaymentProvider } from './provider';

/** Manual bank transfer: the customer transfers an exact, unique amount with the order code in the description.
    An admin confirms it. verifyPayment never says yes by itself. */
export const bankProvider: PaymentProvider = {
  name: 'bank',
  kind: 'manual',
  async createPayment({ orderId }) { return { providerRef: 'bank-' + orderId, data: {} }; },
  async verifyPayment() { return false; }
};

// No 0/O/1/I, so a code said over the phone or typed from a screenshot can't be misread.
const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
export const newOrderCode = () => 'HT-' + Array.from({ length: 5 }, () => ALPHABET[randomInt(ALPHABET.length)]).join('');
/** Base price + 1–99₮, so every open transfer has its own amount. If those 99 are all taken by unpaid
    orders (busy day, or someone placing fake orders), fall back to +100–999₮ instead of refusing the order. */
export const uniqueAmount = (base: number, wide = false) => base + (wide ? randomInt(100, 1000) : randomInt(1, 100));

export function bankDetails() {
  const name = process.env.BANK_NAME, account = process.env.BANK_ACCOUNT_NUMBER, holder = process.env.BANK_ACCOUNT_HOLDER;
  return name && account && holder ? { name, account, holder } : null;
}
