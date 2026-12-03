/* Keepsake types and rules shared by the browser and the server. */
export type KeepsakeColor = { id: string; name_mn: string; name_en: string; hex: string };
export type QrArea = { x: number; y: number; z: number; size: number };
export type TextArea = { x: number; y: number; z: number; width: number; height: number };
export type KeepsakeProduct = {
  id: string; name_mn: string; name_en: string; price_mnt: number; model_url: string | null;
  colors: KeepsakeColor[]; qr_area: QrArea; text_area: TextArea; sort: number; active: boolean;
};
export type Delivery = { method: 'pickup' } | { method: 'delivery'; address: string; district: string; khoroo: number; phone: string };
/** What the customer chose; stored on the order as `keepsake`. */
export type KeepsakeChoice = { productId: string; colorId: string; names: string; delivery: Delivery };
export type KeepsakeStatus = 'in_queue' | 'printing' | 'ready' | 'delivered';
export const KEEPSAKE_STEPS: KeepsakeStatus[] = ['in_queue', 'printing', 'ready', 'delivered'];
export const NAMES_MAX = 24;
export const UB_DISTRICTS = ['Багануур', 'Багахангай', 'Баянгол', 'Баянзүрх', 'Налайх', 'Сонгинохайрхан', 'Сүхбаатар', 'Хан-Уул', 'Чингэлтэй'];

/** Count characters the way people do (♥ and Ө are one each). */
export const charLen = (s: string) => [...s].length;
export const defaultNames = (from: string, to: string) => [...[from.trim(), to.trim()].filter(Boolean).join(' ♥ ')].slice(0, NAMES_MAX).join('');
export const modelKind = (url: string | null) => (!url ? null : /\.fbx(\?|$)/i.test(url) ? 'fbx' : /\.glb(\?|$)/i.test(url) ? 'glb' : null);

const num = (v: unknown, d: number) => (typeof v === 'number' && isFinite(v) ? v : d);
export const qrAreaOf = (a: unknown): QrArea => { const o = (a ?? {}) as Record<string, unknown>; return { x: num(o.x, 0), y: num(o.y, 12), z: num(o.z, 4.05), size: Math.max(1, num(o.size, 46)) }; };
export const textAreaOf = (a: unknown): TextArea => { const o = (a ?? {}) as Record<string, unknown>; return { x: num(o.x, 0), y: num(o.y, -28), z: num(o.z, 4.05), width: Math.max(1, num(o.width, 68)), height: Math.max(1, num(o.height, 11)) }; };
