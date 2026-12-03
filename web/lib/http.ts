import 'server-only';
import { NextResponse } from 'next/server';

/** Every API answer is JSON with a machine `error` code the page turns into a sentence. Never cached. */
export const ok = (data: Record<string, unknown> = {}) => NextResponse.json({ ok: true, ...data }, { headers: { 'Cache-Control': 'no-store' } });
export const fail = (error: string, status = 400, extra: Record<string, unknown> = {}) =>
  NextResponse.json({ ok: false, error, ...extra }, { status, headers: { 'Cache-Control': 'no-store' } });
export async function body(req: Request): Promise<Record<string, unknown>> {
  try { const b = await req.json(); return b && typeof b === 'object' ? b : {}; } catch { return {}; }
}
/** Log server-side with a short tag; the user gets a clear message, never a stack. */
export function logError(where: string, e: unknown) { console.error(`[${where}]`, e instanceof Error ? e.message : e); }
