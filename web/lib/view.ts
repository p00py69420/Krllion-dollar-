import 'server-only';
import { clampToTemplate } from './content';
import { db, signedUrls, type DraftRow } from './server';
import type { LetterView, Template } from './types';

/** Turn stored content into what the letter renders: template limits applied, photos and voice as 10-minute signed URLs. */
export async function buildView(draft: Pick<DraftRow, 'content' | 'voice_path'>, tpl: Template, replied = false): Promise<LetterView> {
  const c = clampToTemplate(draft.content, tpl);
  const voice = tpl.features.voice ? draft.voice_path : null;
  const urls = await signedUrls([...c.moments.map(m => m.photo?.path ?? ''), voice ?? '']);
  return {
    lang: c.lang, slug: tpl.slug, features: tpl.features,
    recipient: c.recipient, signature: c.signature, body: c.body,
    flower: c.flower, table: c.table, light: c.light, paper: c.paper,
    moments: c.moments.map(({ photo, ...m }) => ({
      ...m, photoUrl: photo ? urls[photo.path] ?? null : null,
      photo_x: photo?.x ?? 50, photo_y: photo?.y ?? 50, photo_zoom: photo?.zoom ?? 1
    })),
    openWhen: c.openWhen.filter(o => o.title || o.body).map(({ title, body }) => ({ title, body })),
    voiceUrl: voice ? urls[voice] ?? null : null,
    replied
  };
}

export async function templateById(id: string) {
  const { data } = await db().from('templates').select('*').eq('id', id).maybeSingle();
  return data as Template | null;
}
