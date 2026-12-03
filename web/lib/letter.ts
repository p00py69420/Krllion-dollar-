import 'server-only';
import { db, type DraftRow } from './server';
import { hashToken, looksLikeToken } from './token';
import { templateById } from './view';
import type { OrderRow } from './orders';
import type { Template } from './types';

export type LiveLetter = { order: OrderRow; draft: DraftRow; tpl: Template; tokenHash: string };

/** A letter opens only for a paid order whose current link hash matches. Same null for unknown, revoked or unpaid. */
export async function letterByToken(token: string): Promise<LiveLetter | null> {
  if (!looksLikeToken(token)) return null;
  const tokenHash = hashToken(token);
  const { data: order } = await db().from('orders').select('*').eq('letter_token_hash', tokenHash).eq('status', 'paid').maybeSingle();
  if (!order) return null;
  const [{ data: draft }, tpl] = await Promise.all([
    db().from('drafts').select('id, template_id, content, password_hash, unlock_at, voice_path, updated_at').eq('id', order.draft_id).maybeSingle(),
    templateById(order.template_id)
  ]);
  if (!draft || !tpl) return null;
  return { order: order as OrderRow, draft: draft as DraftRow, tpl, tokenHash };
}
