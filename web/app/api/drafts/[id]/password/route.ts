import bcrypt from 'bcryptjs';
import { db } from '@/lib/server';
import { draftFromRequest } from '@/lib/draft-api';
import { body, fail, ok } from '@/lib/http';

export const dynamic = 'force-dynamic';

/** Letter password: only its bcrypt hash is stored. Empty password removes it. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const d = await draftFromRequest(req, id);
  if (!d) return fail('not_found', 404);
  const pw = String((await body(req)).password ?? '').slice(0, 100);
  if (pw && pw.length < 4) return fail('short');
  await db().from('drafts').update({ password_hash: pw ? await bcrypt.hash(pw, 10) : null }).eq('id', id);
  return ok({ hasPassword: !!pw });
}
