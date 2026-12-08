import 'server-only';
import { db } from './server';
import { logError } from './http';

const DAYS = 30;          // drafts untouched this long, never ordered, are deleted with their files
const BATCH = 25;
const EVERY_MS = 60 * 60e3;

/** Housekeeping, run at most once an hour (piggybacks on draft creation; no cron secret needed).
    Deletes abandoned drafts and their uploaded files so storage can't grow without limit. */
export async function maybeCleanup() {
  try {
    const now = new Date();
    const { data: last } = await db().from('settings').select('value').eq('key', 'last_cleanup').maybeSingle();
    if (last && now.getTime() - Number(last.value) < EVERY_MS) return;
    await db().from('settings').upsert({ key: 'last_cleanup', value: now.getTime(), updated_at: now.toISOString() });

    const before = new Date(now.getTime() - DAYS * 864e5).toISOString();
    const { data: old } = await db().from('drafts').select('id').lt('updated_at', before).limit(BATCH * 4);
    if (!old?.length) return;
    const { data: ordered } = await db().from('orders').select('draft_id').in('draft_id', old.map(d => d.id));
    const keep = new Set((ordered ?? []).map(o => o.draft_id));
    const gone = old.filter(d => !keep.has(d.id)).slice(0, BATCH);
    for (const d of gone) {
      const { data: files } = await db().storage.from('media').list(`drafts/${d.id}`, { limit: 100 });
      if (files?.length) await db().storage.from('media').remove(files.map(f => `drafts/${d.id}/${f.name}`));
      await db().from('drafts').delete().eq('id', d.id);
    }
  } catch (e) { logError('cleanup', e); }
}

/** How many files a draft already has in storage. */
export async function draftFileCount(draftId: string) {
  const { data } = await db().storage.from('media').list(`drafts/${draftId}`, { limit: 200 });
  return data?.length ?? 0;
}
