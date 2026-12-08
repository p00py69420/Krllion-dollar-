import type { DraftContent, Features, Lang, Template } from '@/lib/types';
import type { Dict } from '@/lib/i18n';

export type Draft = { id: string; template_id: string; content: DraftContent; hasPassword: boolean; unlockAt: string | null; voicePath: string | null };
export type Loaded = { draft: Draft; templates: Template[]; urls: Record<string, string>; order: { code: string; status: string } | null };
export type StepProps = { d: Dict; c: DraftContent; tpl: Template; edit: (p: Partial<DraftContent>) => void; upgradeFor: (need: (f: Features, t: Template) => boolean) => Template | null; changeTemplate: (slug: string) => void; lang: Lang };
export type CheckoutProps = { d: Dict; id: string; editKey: string; lang: Lang; tpl: Template; flush: () => Promise<boolean>; onDone: (secret: string, code: string) => void };
