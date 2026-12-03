import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { LetterRow, LetterView, MomentRow, OpenWhenRow, Template } from './types';

export const SIGNED_URL_SECONDS = 600; // 10 minutes

/**
 * Build what the letter page needs. `db` is either the service-role client (recipient, after the token
 * matched) or the sender's own client (preview). Media comes back as short-lived signed URLs.
 */
export async function buildLetterView(db: SupabaseClient, letter: LetterRow, template: Template): Promise<LetterView> {
  const f = template.features;
  const [{ data: ms }, { data: ow }, { data: rep }] = await Promise.all([
    template.max_moments > 0
      ? db.from('moments').select('*').eq('letter_id', letter.id).order('position').limit(template.max_moments)
      : Promise.resolve({ data: [] as MomentRow[] }),
    f.open_when > 0
      ? db.from('open_when_letters').select('*').eq('letter_id', letter.id).order('position').limit(f.open_when)
      : Promise.resolve({ data: [] as OpenWhenRow[] }),
    f.reply ? db.from('replies').select('id').eq('letter_id', letter.id).maybeSingle() : Promise.resolve({ data: null })
  ]);
  const moments = (ms ?? []) as MomentRow[];
  const paths = [
    ...(f.photos ? moments.map(m => m.photo_path).filter((p): p is string => !!p) : []),
    ...(f.voice && letter.voice_path ? [letter.voice_path] : [])
  ];
  const urls = new Map<string, string>();
  if (paths.length) {
    const { data } = await db.storage.from('media').createSignedUrls(paths, SIGNED_URL_SECONDS);
    data?.forEach(d => { if (d.signedUrl && d.path) urls.set(d.path, d.signedUrl); });
  }
  return {
    lang: letter.lang,
    slug: template.slug,
    features: f,
    recipient_name: letter.recipient_name,
    signature: letter.signature,
    body: letter.body.slice(0, template.max_chars),
    flower: letter.flower,
    light: letter.light,
    paper: letter.paper,
    moments: moments.map(m => ({
      id: m.id,
      title: m.title,
      text: m.text,
      photoUrl: f.photos && m.photo_path ? urls.get(m.photo_path) ?? null : null,
      photo_x: m.photo_x,
      photo_y: m.photo_y,
      photo_zoom: m.photo_zoom,
      place_name: f.place ? m.place_name : null,
      lat: f.place ? m.lat : null,
      lng: f.place ? m.lng : null,
      song_url: f.song ? m.song_url : null
    })),
    openWhen: ((ow ?? []) as OpenWhenRow[]).filter(o => o.title || o.body).map(o => ({ title: o.title, body: o.body })),
    voiceUrl: f.voice && letter.voice_path ? urls.get(letter.voice_path) ?? null : null,
    replied: !!rep
  };
}

/** Problems that block payment, checked on the server. */
export function checkoutProblems(letter: LetterRow, template: Template, momentCount: number, d: { needRecipient: string; needBody: string; overLimit: (n: number) => string; tooManyMoments: (n: number) => string }) {
  const out: string[] = [];
  if (!letter.recipient_name.trim()) out.push(d.needRecipient);
  if (!letter.body.trim()) out.push(d.needBody);
  const over = [...letter.body].length - template.max_chars;
  if (over > 0) out.push(d.overLimit(over));
  if (momentCount > template.max_moments) out.push(d.tooManyMoments(template.max_moments));
  return out;
}
