import { db, rateLimit, clientIp, templateBySlug } from '@/lib/server';
import { hashToken, newToken } from '@/lib/token';
import { emptyContent } from '@/lib/content';
import { sampleContent } from '@/lib/samples';
import { body, fail, logError, ok } from '@/lib/http';

export const dynamic = 'force-dynamic';

/** Start a draft: no account. The edit key is returned once; only its hash is stored. */
export async function POST(req: Request) {
  const b = await body(req);
  const tpl = await templateBySlug(String(b.template || ''));
  if (!tpl || !tpl.active) return fail('template', 404);
  const rl = await rateLimit('draft-create', await clientIp(), 40, 60);
  if (!rl.ok) return fail('rate', 429);
  await rl.fail();
  const lang = b.lang === 'en' ? 'en' : 'mn';
  const key = newToken();
  const content = b.mode === 'example' ? sampleContent(tpl, lang) : emptyContent(lang);
  const { data, error } = await db().from('drafts').insert({ template_id: tpl.id, edit_key_hash: hashToken(key), content }).select('id').single();
  if (error || !data) { logError('draft create', error); return fail('server', 500); }
  return ok({ id: data.id, key, slug: tpl.slug });
}
