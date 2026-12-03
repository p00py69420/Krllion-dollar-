import 'server-only';
import type { PaymentProvider } from './provider';

export const MOCK_CONFIRMED = 'mock-confirmed';

/** Test provider. "Paying" sets provider_ref to MOCK_CONFIRMED (server-side, owner only); verify reads it back. */
export const mockProvider: PaymentProvider = {
  name: 'mock',
  kind: 'auto',
  async createPayment({ orderId }) {
    return { providerRef: 'mock-' + orderId, data: {} };
  },
  async verifyPayment({ providerRef }) {
    return providerRef === MOCK_CONFIRMED;
  }
};

export const mockAllowed = () => (process.env.PAYMENT_PROVIDER || 'mock') === 'mock' || process.env.ALLOW_MOCK_PAYMENTS === 'true';
