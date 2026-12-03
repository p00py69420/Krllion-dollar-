export type ProviderName = 'bank' | 'qpay';

export type CreatedPayment = {
  providerRef: string;
  data: { qrImage?: string; qrText?: string; links?: { name: string; logo?: string; link: string }[] };
};

/** Every payment provider implements this. 'auto' providers confirm payment themselves (server to server);
    'manual' ones (bank transfer) are confirmed only by an admin server action. The browser never decides. */
export interface PaymentProvider {
  name: ProviderName;
  kind: 'auto' | 'manual';
  createPayment(o: { orderId: string; amount: number; description: string; callbackUrl: string }): Promise<CreatedPayment>;
  verifyPayment(o: { orderId: string; providerRef: string | null; amount: number }): Promise<boolean>;
}
