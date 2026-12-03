export type ProviderName = 'mock' | 'qpay' | 'bank';

export type CreatedPayment = {
  providerRef: string;
  /** Shown on our payment page */
  data: { qrImage?: string; qrText?: string; links?: { name: string; logo?: string; link: string }[] };
};

/**
 * Every payment provider implements this. Payment status always comes from the server:
 * automatic providers answer verifyPayment; manual ones (bank transfer) are confirmed only by an admin action.
 */
export interface PaymentProvider {
  name: ProviderName;
  /** 'auto': the provider can confirm payment itself. 'manual': a person confirms it in /admin/orders. */
  kind: 'auto' | 'manual';
  createPayment(o: { orderId: string; amount: number; description: string; callbackUrl: string }): Promise<CreatedPayment>;
  /** Ask the provider (server to server) whether this order is fully paid. Never trust the browser. */
  verifyPayment(o: { orderId: string; providerRef: string | null; amount: number }): Promise<boolean>;
}
