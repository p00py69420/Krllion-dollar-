import { z } from 'zod';

/* Every request body and form the server accepts is checked here first. Anything that doesn't match
   is refused with a generic error code; raw input is never echoed back. Deep content (letter text, moments)
   is additionally cleaned by sanitizeContent() in lib/content.ts. */

export const UUID = z.string().regex(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);
export const TOKEN = z.string().regex(/^[A-Za-z0-9_-]{43}$/); // 32 random bytes, base64url
export const SHORT_ID = z.string().regex(/^[0-9A-Za-z]{10}$/);
export const PHONE = z.string().transform(s => s.replace(/\D/g, '')).pipe(z.string().regex(/^[0-9]{8}$/));
export const ORDER_CODE = z.string().trim().toUpperCase().transform(s => s.replace(/^HT-?/, 'HT-')).pipe(z.string().regex(/^HT-[2-9A-HJ-NP-Z]{5}$/));
export const LANG = z.enum(['mn', 'en']).catch('mn');
export const SLUG = z.enum(['note', 'letter', 'garden', 'heirloom']);

/** `template` is accepted (and ignored) so old links and cached pages keep working. */
export const StartDraft = z.object({ template: SLUG.optional(), mode: z.enum(['example', 'blank']).catch('blank'), lang: LANG }).strict();

export const SaveDraft = z.object({
  content: z.record(z.string(), z.unknown()).optional(), // shape enforced by sanitizeContent
  unlockAt: z.union([z.iso.datetime({ offset: true }), z.null()]).optional(),
  voicePath: z.union([z.string().max(200), z.null()]).optional()
}).strict();

export const ChangeTemplate = z.object({ slug: SLUG }).strict();
export const UploadRequest = z.object({ kind: z.enum(['photo', 'voice']).catch('photo'), ext: z.string().toLowerCase().max(5) }).strict();
export const ScreenshotRequest = z.object({ ext: z.enum(['jpg', 'jpeg', 'png', 'webp']) }).strict();

export const LETTER_PASSWORD_MIN = 6;
export const SetPassword = z.object({ password: z.union([z.literal(''), z.string().min(LETTER_PASSWORD_MIN).max(100)]) }).strict();

const Delivery = z.discriminatedUnion('method', [
  z.object({ method: z.literal('pickup') }).strict(),
  z.object({ method: z.literal('delivery'), address: z.string().trim().min(1).max(200), district: z.string().max(40), khoroo: z.coerce.number().int().min(1).max(50), phone: PHONE }).strict()
]);

export const PlaceOrder = z.object({
  name: z.string().trim().min(1).max(80),
  phone: PHONE,
  email: z.union([z.literal(''), z.email().max(200)]).optional().default(''),
  lang: LANG,
  /** keepsake: the design comes from the saved draft; only delivery is chosen at checkout */
  kind: z.enum(['keepsake', 'digital']).optional().default('keepsake'),
  delivery: Delivery.optional()
}).strict();

export const Claim = z.object({ screenshotPath: z.string().max(200).nullable().optional() });
/** 6-digit payment code; spaces and dashes typed by the customer are ignored. */
export const PAYMENT_CODE = z.string().trim().transform(s => s.replace(/[\s-]/g, '')).pipe(z.string().regex(/^[1-9][0-9]{5}$/));
export const Find = z.object({ phone: PHONE, code: z.union([PAYMENT_CODE, ORDER_CODE]) }).strict();
export const Unlock = z.object({ token: TOKEN, password: z.string().min(1).max(200) }).strict();
export const Reply = z.object({ token: TOKEN, body: z.string().trim().min(1).max(1000) }).strict();

/* admin forms */
export const AdminLogin = z.object({ password: z.string().min(1).max(200) });
export const OrderId = z.object({ id: UUID });
export const RejectForm = z.object({ id: UUID, reason: z.string().trim().max(300).optional().default('') });
export const KeepsakeStatusForm = z.object({ id: UUID, status: z.enum(['in_queue', 'printing', 'ready', 'delivered']) });
export const ShortLinkForm = z.object({ draft: UUID, active: z.literal('on').optional() });
export const DeliveryPriceForm = z.object({ delivery_price_mnt: z.coerce.number().int().min(0).max(1_000_000) });
const money = z.union([z.literal(''), z.coerce.number().int().min(0).max(10_000_000)]).transform(v => (v === '' || v === 0 ? null : v));
export const SettingsForm = z.object({
  keepsakePrice: money, digitalPrice: money, digitalEnabled: z.literal('on').optional(),
  deliveryPrice: z.coerce.number().int().min(0).max(1_000_000),
  dailyLimit: z.coerce.number().int().min(1).max(500), productionDays: z.coerce.number().int().min(0).max(60),
  cutoffs: z.string().max(4000) // JSON array, checked below
});
export const CutoffList = z.array(z.object({
  orderBy: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), banner_mn: z.string().trim().max(200), banner_en: z.string().trim().max(200)
}).strict()).max(12);
export const TemplateForm = z.object({
  id: UUID, name_mn: z.string().trim().min(1).max(60), name_en: z.string().trim().min(1).max(60),
  tagline_mn: z.string().max(160).optional().default(''), tagline_en: z.string().max(160).optional().default(''),
  price_mnt: z.coerce.number().int().min(1000).max(10_000_000), max_chars: z.coerce.number().int().min(50).max(20000),
  max_moments: z.coerce.number().int().min(0).max(12), active: z.literal('on').optional()
});
const Color = z.object({ id: z.string().regex(/^[a-z0-9-]{1,40}$/), name_mn: z.string().min(1).max(40), name_en: z.string().min(1).max(40), hex: z.string().regex(/^#[0-9a-f]{6}$/i) }).strict();
const Num = z.number().finite();
export const ProductInput = z.object({
  id: UUID, name_mn: z.string().trim().min(1).max(80), name_en: z.string().trim().min(1).max(80),
  price_mnt: z.number().int().min(0).max(10_000_000),
  model_url: z.union([z.literal(''), z.string().max(500).regex(/^(https:\/\/[^\s]+|\/models\/keepsake\/[A-Za-z0-9._/-]+)\.(glb|fbx)(\?[^\s]*)?$/i)]),
  colors: z.string().max(5000).transform((s, ctx) => { try { return JSON.parse(s); } catch { ctx.addIssue({ code: 'custom', message: 'json' }); return z.NEVER; } }).pipe(z.array(Color).min(1).max(12)),
  qr_area: z.object({ x: Num, y: Num, z: Num, size: Num.positive() }).strict(),
  text_area: z.object({ x: Num, y: Num, z: Num, width: Num.positive(), height: Num.positive() }).strict(),
  active: z.boolean()
}).strict();
export const ModelUpload = z.object({ productId: UUID, fileName: z.string().max(200).regex(/\.(glb|fbx)$/i) });

/** Parse a JSON request body; null when it doesn't match (or isn't JSON). */
export async function parseBody<T extends z.ZodType>(req: Request, schema: T): Promise<z.output<T> | null> {
  let raw: unknown;
  try { raw = await req.json(); } catch { return null; }
  const r = schema.safeParse(raw);
  return r.success ? r.data : null;
}
/** Parse a server action's FormData. */
export function parseForm<T extends z.ZodType>(fd: FormData, schema: T): z.output<T> | null {
  const r = schema.safeParse(Object.fromEntries(fd.entries()));
  return r.success ? r.data : null;
}

/** Like parseBody, but returns the path of the first problem so the page can say which field to fix. */
export async function parseBodyWithIssue<T extends z.ZodType>(req: Request, schema: T): Promise<{ data: z.output<T>; issue?: undefined } | { data?: undefined; issue: (string | number)[] }> {
  let raw: unknown;
  try { raw = await req.json(); } catch { return { issue: ['body'] }; }
  const r = schema.safeParse(raw);
  return r.success ? { data: r.data } : { issue: (r.error.issues[0]?.path ?? ['body']) as (string | number)[] };
}

/* ---------- Payments: confirm, reject, bank statement import ---------- */
export const TXN_KEY = z.string().regex(/^(ref|h):[\w\-./:]{1,140}$/);
export const ConfirmForm = z.object({ id: UUID, txnKey: z.union([TXN_KEY, z.literal('')]).optional() });
export const DismissForm = z.object({ txnKey: TXN_KEY });
export const StatementRow = z.object({
  ref: z.string().trim().max(120).optional().default(''),
  date: z.string().trim().max(40).optional().default(''),
  amount: z.number().int().positive().max(100_000_000),
  description: z.string().max(500).default('')
}).strict();
export const StatementImport = z.array(StatementRow).min(1).max(3000);
export const ColumnMapping = z.object({
  headerRow: z.number().int().min(0).max(50),
  date: z.string().max(100), amount: z.string().min(1).max(100), description: z.string().min(1).max(100), ref: z.string().max(100)
}).strict();
export type ColumnMappingT = z.infer<typeof ColumnMapping>;
