/**
 * The one product: a 3D-printed keepsake with a QR code and names, which opens a digital letter.
 * Every letter has every feature; there are no tiers. Shared by the browser and the server.
 */
import type { DraftContent, Features } from './types';

/** Limits every letter gets. */
export const LIMITS = { chars: 6000, moments: 12, openWhen: 3 } as const;

/** Features that are always available; day→night and the reply box are switched on by the sender. */
export const BASE_FEATURES: Features = {
  photos: true, petals: true, place: true, song: true, password: true, countdown: true,
  voice: true, open_when: LIMITS.openWhen, day_night: false, reply: true, butterflies: true
};
export const featuresOf = (c: Pick<DraftContent, 'extras'>): Features => ({
  ...BASE_FEATURES, day_night: c.extras.dayNight, reply: c.extras.reply
});

/** What the customer buys. "digital" exists only when the shop owner turns it on (for people abroad). */
export type ProductKind = 'keepsake' | 'digital';

/** Public prices and production info, from admin settings. A price of null means "not for sale": hide that option. */
export type Offer = {
  keepsakePrice: number | null;
  digitalPrice: number | null;
  deliveryPrice: number;
  readyOn: string | null;              // YYYY-MM-DD for an order placed now
  banner: { mn: string; en: string } | null;
};
export const offerAvailable = (o: Offer, k: ProductKind) => (k === 'keepsake' ? o.keepsakePrice : o.digitalPrice) != null;

/** "2026-12-18" → "12.18" */
export const shortDate = (iso: string) => `${iso.slice(5, 7)}.${iso.slice(8, 10)}`;
