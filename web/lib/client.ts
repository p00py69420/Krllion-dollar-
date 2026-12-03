'use client';
/* Browser helpers shared by the editor, preview and order pages. */

const KEY = (id: string) => 'hairt:draft:' + id;
type Saved = { id: string; key: string; slug: string; at: number; recipient?: string };

export function rememberDraft(d: Omit<Saved, 'at'>) {
  try {
    localStorage.setItem(KEY(d.id), d.key);
    const list = listDrafts().filter(x => x.id !== d.id);
    localStorage.setItem('hairt:drafts', JSON.stringify([{ ...d, at: Date.now() }, ...list].slice(0, 20)));
  } catch { /* storage off */ }
}
export function draftKey(id: string) { try { return localStorage.getItem(KEY(id)); } catch { return null; } }
export function listDrafts(): Saved[] { try { return JSON.parse(localStorage.getItem('hairt:drafts') || '[]'); } catch { return []; } }
export function touchDraft(id: string, recipient: string) {
  try { localStorage.setItem('hairt:drafts', JSON.stringify(listDrafts().map(x => (x.id === id ? { ...x, recipient, at: Date.now() } : x)))); } catch { /* ignore */ }
}

export function rememberOrder(secret: string, code: string) {
  try {
    const list = listOrders().filter(o => o.code !== code);
    localStorage.setItem('hairt:orders', JSON.stringify([{ secret, code, at: Date.now() }, ...list].slice(0, 20)));
  } catch { /* ignore */ }
}
export function listOrders(): { secret: string; code: string; at: number }[] { try { return JSON.parse(localStorage.getItem('hairt:orders') || '[]'); } catch { return []; } }

export async function copyText(s: string) {
  try { await navigator.clipboard.writeText(s); return true; } catch {
    const ta = document.createElement('textarea'); ta.value = s; document.body.appendChild(ta); ta.select();
    const ok = document.execCommand('copy'); ta.remove(); return ok;
  }
}

/** JSON fetch that never throws: { ok, status, data }. */
export async function api<T = Record<string, unknown>>(url: string, init?: RequestInit & { json?: unknown; editKey?: string }) {
  try {
    const headers: Record<string, string> = { ...(init?.json !== undefined ? { 'content-type': 'application/json' } : {}), ...(init?.editKey ? { 'x-edit-key': init.editKey } : {}) };
    const r = await fetch(url, { ...init, headers: { ...headers, ...(init?.headers as Record<string, string>) }, body: init?.json !== undefined ? JSON.stringify(init.json) : init?.body });
    const data = (await r.json().catch(() => ({}))) as T & { error?: string };
    return { ok: r.ok, status: r.status, data };
  } catch {
    return { ok: false, status: 0, data: { error: 'network' } as T & { error?: string } };
  }
}

/** Upload a file to a signed Supabase Storage URL issued by our server. */
export async function uploadSigned(signedUrl: string, file: Blob) {
  try {
    const fd = new FormData();
    fd.append('cacheControl', '3600');
    fd.append('', file);
    const r = await fetch(signedUrl, { method: 'PUT', body: fd, headers: { 'x-upsert': 'true' } });
    return r.ok;
  } catch { return false; }
}
