import 'server-only';
import { draftWithKey } from './server';

/** Draft routes authenticate with the edit key in the x-edit-key header. */
export async function draftFromRequest(req: Request, id: string) {
  return draftWithKey(id, req.headers.get('x-edit-key'));
}
