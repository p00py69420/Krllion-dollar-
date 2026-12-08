import { randomUUID } from 'crypto';
import { clientIp, db, rateLimit } from '@/lib/server';
import { draftFileCount } from '@/lib/cleanup';
import { draftFromRequest } from '@/lib/draft-api';
import { fail, logError, ok } from '@/lib/http';
import { parseBody, UploadRequest } from '@/lib/validation';

export const dynamic = 'force-dynamic';
const EXT: Record<string, string[]> = { photo: ['jpg', 'jpeg', 'png', 'webp'], voice: ['m4a', 'mp3', 'aac', 'wav', 'ogg', 'webm'] };

/** A one-time signed upload URL into the private bucket, under this draft's folder. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const d = await draftFromRequest(req, id);
  if (!d) return fail('not_found', 404);
  const b = await parseBody(req, UploadRequest);
  if (!b) return fail('type');
  const { kind, ext } = b;
  if (!EXT[kind].includes(ext)) return fail('type');
  // Per draft, per address and in total; plus a cap on files a draft can hold (12 photos + voice + replacements).
  const [rl, ip] = await Promise.all([rateLimit('upload', id, 40, 60), rateLimit('upload-ip', await clientIp(), 60, 60)]);
  if (!rl.ok || !ip.ok) return fail('rate', 429);
  if ((await draftFileCount(id)) >= 40) return fail('full', 409);
  await Promise.all([rl.fail(), ip.fail()]);
  const path = kind === 'voice' ? `drafts/${id}/voice-${randomUUID().slice(0, 8)}.${ext}` : `drafts/${id}/${randomUUID()}.${ext}`;
  const { data, error } = await db().storage.from('media').createSignedUploadUrl(path);
  if (error || !data) { logError('upload url', error); return fail('server', 500); }
  const { data: read } = await db().storage.from('media').createSignedUrl(path, 3600);
  return ok({ path, signedUrl: data.signedUrl, readUrl: read?.signedUrl ?? null });
}
