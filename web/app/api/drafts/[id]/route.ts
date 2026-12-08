import { db, listTemplates, signedUrls } from '@/lib/server';
import { draftFromRequest } from '@/lib/draft-api';
import { sanitizeContent } from '@/lib/content';
import { fail, logError, ok } from '@/lib/http';
import { parseBody, SaveDraft } from '@/lib/validation';
import { OPEN } from '@/lib/orders';

export const dynamic = 'force-dynamic';
type P = { params: Promise<{ id: string }> };

export async function GET(req: Request, { params }: P) {
  const { id } = await params;
  const d = await draftFromRequest(req, id);
  if (!d) return fail('not_found', 404);
  const [templates, urls, orders] = await Promise.all([
    listTemplates(),
    signedUrls([...d.content.moments.map(m => m.photo?.path ?? ''), d.voice_path ?? ''], 3600),
    db().from('orders').select('code, status').eq('draft_id', id).order('created_at', { ascending: false }).limit(1)
  ]);
  const order = orders.data?.[0] ?? null;
  return ok({
    draft: { id: d.id, template_id: d.template_id, content: d.content, hasPassword: !!d.password_hash, unlockAt: d.unlock_at, voicePath: d.voice_path, updatedAt: d.updated_at },
    templates, urls, order: order && OPEN.includes(order.status) ? order : order?.status === 'paid' ? order : null
  });
}

/** Autosave. Content is cleaned server-side; template limits are applied when the letter is shown. */
export async function PUT(req: Request, { params }: P) {
  const { id } = await params;
  const d = await draftFromRequest(req, id);
  if (!d) return fail('not_found', 404);
  const b = await parseBody(req, SaveDraft);
  if (!b) return fail('invalid');
  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (b.content !== undefined) patch.content = sanitizeContent(b.content, id);
  if (b.unlockAt !== undefined) {
    const t = b.unlockAt ? new Date(b.unlockAt) : null;
    patch.unlock_at = t && !isNaN(+t) ? t.toISOString() : null;
  }
  if (b.voicePath !== undefined) {
    const v = typeof b.voicePath === 'string' && b.voicePath.startsWith(`drafts/${id}/voice`) && !b.voicePath.includes('..') ? b.voicePath : null;
    patch.voice_path = v;
  }
  const { error } = await db().from('drafts').update(patch).eq('id', id);
  if (error) { logError('draft save', error); return fail('server', 500); }
  return ok({ savedAt: patch.updated_at });
}
