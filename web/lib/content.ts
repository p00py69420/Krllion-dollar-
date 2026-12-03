import type { DraftContent, Features, Flower, Lang, Light, Moment, OpenWhen, Paper, Table, Template } from './types';
import { FLOWERS, LIGHTS, PAPERS, TABLES } from './types';
import { songEmbed } from './song';

const str = (v: unknown, max: number) => (typeof v === 'string' ? v.slice(0, max) : '');
const num = (v: unknown, lo: number, hi: number, d: number) => (typeof v === 'number' && isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d);
const oneOf = <T extends string>(v: unknown, list: readonly T[], d: T): T => (list.includes(v as T) ? (v as T) : d);
const id = (v: unknown) => (typeof v === 'string' && /^[a-z0-9-]{4,40}$/i.test(v) ? v : Math.random().toString(36).slice(2, 10));

export const emptyContent = (lang: Lang = 'mn'): DraftContent => ({
  lang, recipient: '', signature: '', body: '', flower: 'rose', table: 'oak', light: 'day', paper: 'ivory', moments: [], openWhen: []
});

/** Clean anything coming from a browser before it is stored. Photo paths must belong to this draft. */
export function sanitizeContent(raw: unknown, draftId: string): DraftContent {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const moments = (Array.isArray(r.moments) ? r.moments : []).slice(0, 12).map((m0): Moment => {
    const m = (m0 && typeof m0 === 'object' ? m0 : {}) as Record<string, unknown>;
    const p = m.photo as Record<string, unknown> | null;
    const pl = m.place as Record<string, unknown> | null;
    const path = p && typeof p.path === 'string' && p.path.startsWith(`drafts/${draftId}/`) && !p.path.includes('..') ? p.path : null;
    const song = str(m.song, 300).trim();
    return {
      id: id(m.id), title: str(m.title, 80), text: str(m.text, 800), date: /^\d{4}-\d{2}-\d{2}$/.test(String(m.date)) ? String(m.date) : '',
      photo: path ? { path, x: num(p!.x, 0, 100, 50), y: num(p!.y, 0, 100, 50), zoom: num(p!.zoom, 1, 3, 1) } : null,
      place: pl && (str(pl.name, 120) || typeof pl.lat === 'number') ? { name: str(pl.name, 120), lat: typeof pl.lat === 'number' ? num(pl.lat, -90, 90, 0) : null, lng: typeof pl.lng === 'number' ? num(pl.lng, -180, 180, 0) : null } : null,
      song: song && songEmbed(song) ? song : ''
    };
  });
  const openWhen = (Array.isArray(r.openWhen) ? r.openWhen : []).slice(0, 3).map((o0): OpenWhen => {
    const o = (o0 && typeof o0 === 'object' ? o0 : {}) as Record<string, unknown>;
    return { id: id(o.id), title: str(o.title, 80), body: str(o.body, 2000) };
  });
  return {
    lang: r.lang === 'en' ? 'en' : 'mn',
    recipient: str(r.recipient, 60), signature: str(r.signature, 60), body: str(r.body, 12000),
    flower: oneOf<Flower>(r.flower, FLOWERS, 'rose'), table: oneOf<Table>(r.table, TABLES, 'oak'),
    light: oneOf<Light>(r.light, LIGHTS, 'day'), paper: oneOf<Paper>(r.paper, PAPERS, 'ivory'),
    moments, openWhen
  };
}

/** What a template allows, applied when the letter is shown (so a downgrade never leaks paid features). */
export function clampToTemplate(c: DraftContent, t: Template): DraftContent {
  const f: Features = t.features;
  return {
    ...c,
    body: [...c.body].slice(0, t.max_chars).join(''),
    moments: c.moments.slice(0, t.max_moments).map(m => ({ ...m, photo: f.photos ? m.photo : null, place: f.place ? m.place : null, song: f.song ? m.song : '' })),
    openWhen: c.openWhen.slice(0, f.open_when)
  };
}

/** Problems that stop an order, in the interface language. */
export function orderProblems(c: DraftContent, t: Template, d: { needRecipient: string; needBody: string; overLimit: (n: number) => string; tooManyMoments: (n: number) => string }) {
  const out: string[] = [];
  if (!c.recipient.trim()) out.push(d.needRecipient);
  if (!c.body.trim()) out.push(d.needBody);
  const over = [...c.body].length - t.max_chars;
  if (over > 0) out.push(d.overLimit(over));
  if (c.moments.length > t.max_moments) out.push(d.tooManyMoments(t.max_moments));
  return out;
}
