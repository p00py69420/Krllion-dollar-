import { db, templateBySlug } from '@/lib/server';
import { draftFromRequest } from '@/lib/draft-api';
import { fail, ok } from '@/lib/http';
import { ChangeTemplate, parseBody } from '@/lib/validation';
import { OPEN } from '@/lib/orders';

export const dynamic = 'force-dynamic';

/** Upgrade or switch template. Content is never trimmed here; limits apply only when the letter is shown. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const d = await draftFromRequest(req, id);
  if (!d) return fail('not_found', 404);
  const b = await parseBody(req, ChangeTemplate);
  if (!b) return fail('invalid');
  const tpl = await templateBySlug(b.slug);
  if (!tpl || !tpl.active) return fail('template', 404);
  const { data: busy } = await db().from('orders').select('code').eq('draft_id', id).in('status', [...OPEN, 'paid']).limit(1);
  if (busy?.length) return fail('locked', 409, { code: busy[0].code });
  await db().from('drafts').update({ template_id: tpl.id, updated_at: new Date().toISOString() }).eq('id', id);
  return ok({ template_id: tpl.id });
}
