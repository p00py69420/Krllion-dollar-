import 'server-only';
import { clampContent, withDefaults } from './content';
import { featuresOf } from './product';
import { musicView } from './music-view';
import { db, signedUrls, type DraftRow } from './server';
import type { LetterView, Template } from './types';

/** Turn stored content into what the letter renders: limits applied, photos and voice as 10-minute signed URLs. */
export async function buildView(draft: Pick<DraftRow, 'content' | 'voice_path'>, replied = false): Promise<LetterView> {
  const c = clampContent(withDefaults(draft.content));
  const urls = await signedUrls([...c.moments.map(m => m.photo?.path ?? ''), draft.voice_path ?? '']);
  return {
    lang: c.lang, features: featuresOf(c), music: musicView(c.music),
    recipient: c.recipient, signature: c.signature, body: c.body,
    flower: c.flower, table: c.table, light: c.light, paper: c.paper,
    moments: c.moments.map(({ photo, ...m }) => ({
      ...m, photoUrl: photo ? urls[photo.path] ?? null : null,
      photo_x: photo?.x ?? 50, photo_y: photo?.y ?? 50, photo_zoom: photo?.zoom ?? 1
    })),
    openWhen: c.openWhen.filter(o => o.title || o.body).map(({ title, body }) => ({ title, body })),
    voiceUrl: draft.voice_path ? urls[draft.voice_path] ?? null : null,
    replied
  };
}

/** Old rows: orders and drafts still point at a template row (kept only as a foreign key). */
export async function templateById(id: string) {
  const { data } = await db().from('templates').select('*').eq('id', id).maybeSingle();
  return data as Template | null;
}
