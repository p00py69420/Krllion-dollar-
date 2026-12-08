import 'server-only';
import { createHash } from 'crypto';
import { headers } from 'next/headers';
import { supabaseAdmin } from './supabase/admin';
import { hashToken } from './token';
import type { DraftContent, Template } from './types';
import { emptyContent } from './content';

export const db = supabaseAdmin;

export async function clientIp() {
  const h = await headers();
  return (h.get('x-real-ip') || h.get('x-forwarded-for')?.split(',')[0] || '0.0.0.0').trim();
}

/** true = allowed. Counts attempts for `key` within the window; call `fail` to record one. */
export async function rateLimit(scope: string, ident: string, max: number, minutes: number) {
  const key = createHash('sha256').update(scope + '|' + ident).digest('hex');
  const since = new Date(Date.now() - minutes * 60e3).toISOString();
  const { count } = await db().from('rate_limits').select('id', { count: 'exact', head: true }).eq('key', key).gte('created_at', since);
  return { ok: (count ?? 0) < max, fail: async () => { await db().from('rate_limits').insert({ key }); } };
}

export async function listTemplates(all = false): Promise<Template[]> {
  let q = db().from('templates').select('*').order('sort');
  if (!all) q = q.eq('active', true);
  const { data, error } = await q;
  if (error) console.error('[templates]', error.message);
  return (data ?? []) as Template[];
}
/** Drafts and orders still need a template row (foreign key). Every letter now uses the full one. */
export async function mainTemplate() {
  return (await templateBySlug('heirloom')) ?? (await listTemplates(true))[0] ?? null;
}
export async function templateBySlug(slug: string) {
  const { data } = await db().from('templates').select('*').eq('slug', slug).maybeSingle();
  return data as Template | null;
}

export type DraftRow = { id: string; template_id: string; content: DraftContent; password_hash: string | null; unlock_at: string | null; voice_path: string | null; updated_at: string };

/** A draft is opened only with its edit key. Same "not found" answer whether the id or the key is wrong. */
export async function draftWithKey(id: string, key: string | null | undefined): Promise<DraftRow | null> {
  if (!key || !/^[0-9a-f-]{36}$/.test(id)) return null;
  const { data } = await db().from('drafts').select('id, template_id, content, password_hash, unlock_at, voice_path, updated_at, edit_key_hash').eq('id', id).maybeSingle();
  if (!data || data.edit_key_hash !== hashToken(key)) return null;
  const row: Omit<typeof data, 'edit_key_hash'> & { edit_key_hash?: string } = { ...data };
  delete row.edit_key_hash;
  return { ...row, content: { ...emptyContent(), ...(row.content as DraftContent) } } as DraftRow;
}

export async function signedUrls(paths: string[], seconds = 600) {
  const urls: Record<string, string> = {};
  const list = [...new Set(paths.filter(Boolean))];
  if (!list.length) return urls;
  const { data } = await db().storage.from('media').createSignedUrls(list, seconds);
  data?.forEach(d => { if (d.path && d.signedUrl) urls[d.path] = d.signedUrl; });
  return urls;
}
