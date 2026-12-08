import type { DraftContent, Lang } from '@/lib/types';
import type { Dict } from '@/lib/i18n';
import type { KeepsakeProduct } from '@/lib/keepsake-shared';
import type { Offer } from '@/lib/product';

export type Draft = { id: string; template_id: string; content: DraftContent; hasPassword: boolean; unlockAt: string | null; voicePath: string | null };
export type Loaded = {
  draft: Draft; urls: Record<string, string>; order: { code: string; status: string } | null;
  products: KeepsakeProduct[]; qrUrl: string; offer: Offer;
};
export type StepProps = { d: Dict; c: DraftContent; edit: (p: Partial<DraftContent>) => void; lang: Lang; data: Loaded };
export type CheckoutProps = { d: Dict; id: string; editKey: string; lang: Lang; c: DraftContent; data: Loaded; flush: () => Promise<boolean>; onDone: (secret: string, code: string) => void };
