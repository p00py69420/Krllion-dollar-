import { db, rateLimit, clientIp, mainTemplate } from '@/lib/server';
import { hashToken, newToken } from '@/lib/token';
import { after } from 'next/server';
import { emptyContent } from '@/lib/content';
import { maybeCleanup } from '@/lib/cleanup';
import { sampleContent } from '@/lib/samples';
import { fail, logError, ok } from '@/lib/http';
import { parseBody, StartDraft } from '@/lib/validation';

export const dynamic = 'force-dynamic';

/** Start a draft: no account. The edit key is returned once; only its hash is stored. */
export async function POST(req: Request) {
  const b = await parseBody(req, StartDraft);
  if (!b) return fail('invalid');
  const tpl = await mainTemplate();
  if (!tpl) return fail('server', 500);
  // 20 new drafts an hour per address, and a site-wide ceiling so a script can't fill the database.
  const [rl, all] = await Promise.all([rateLimit('draft-create', await clientIp(), 20, 60), rateLimit('draft-create-all', '*', 600, 60)]);
  if (!rl.ok || !all.ok) return fail('rate', 429);
  await Promise.all([rl.fail(), all.fail()]);
  after(maybeCleanup);
  const key = newToken();
  const content = b.mode === 'example' ? sampleContent(b.lang) : emptyContent(b.lang);
  const { data, error } = await db().from('drafts').insert({ template_id: tpl.id, edit_key_hash: hashToken(key), content }).select('id').single();
  if (error || !data) { logError('draft create', error); return fail('server', 500); }
  return ok({ id: data.id, key, slug: 'hairt' });
}
