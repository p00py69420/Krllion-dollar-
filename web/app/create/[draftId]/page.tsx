import { notFound, redirect } from 'next/navigation';
import { getUser } from '@/lib/supabase/server';
import { listTemplates } from '@/lib/templates';
import { getLang } from '@/lib/lang';
import { SIGNED_URL_SECONDS } from '@/lib/letters';
import { Editor } from '@/components/editor/Editor';
import type { LetterRow, MomentRow, OpenWhenRow } from '@/lib/types';

export const metadata = { title: 'Бичих / Write', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function EditLetter({ params }: { params: Promise<{ draftId: string }> }) {
  const { draftId } = await params;
  const { supabase, user } = await getUser();
  if (!user) redirect(`/login?next=/create/${draftId}`);
  const [{ data: letter }, { data: moments }, { data: ow }, templates, lang] = await Promise.all([
    supabase.from('letters').select('id, template_id, lang, recipient_name, signature, body, flower, light, paper, unlock_at, voice_path, status, has_password').eq('id', draftId).maybeSingle(),
    supabase.from('moments').select('*').eq('letter_id', draftId).order('position'),
    supabase.from('open_when_letters').select('*').eq('letter_id', draftId).order('position'),
    listTemplates(),
    getLang()
  ]);
  if (!letter) notFound();
  const l = letter as unknown as LetterRow;
  const ms = (moments ?? []) as MomentRow[];
  const paths = [...ms.map(m => m.photo_path).filter((p): p is string => !!p), ...(l.voice_path ? [l.voice_path] : [])];
  const urls: Record<string, string> = {};
  if (paths.length) {
    const { data } = await supabase.storage.from('media').createSignedUrls(paths, SIGNED_URL_SECONDS * 6);
    data?.forEach(d => { if (d.path && d.signedUrl) urls[d.path] = d.signedUrl; });
  }
  return (
    <Editor
      uiLang={lang}
      templates={templates}
      userId={user.id}
      letterId={l.id}
      status={l.status}
      passwordSet={!!(letter as { has_password?: boolean }).has_password}
      initial={{ template_id: l.template_id, lang: l.lang, recipient_name: l.recipient_name, signature: l.signature, body: l.body, flower: l.flower, light: l.light, paper: l.paper, unlock_at: l.unlock_at, voice_path: l.voice_path }}
      initialMoments={ms.map(m => ({ ...m, photoUrl: m.photo_path ? urls[m.photo_path] ?? null : null }))}
      initialOpenWhen={(ow ?? []) as OpenWhenRow[]}
      voiceUrl={l.voice_path ? urls[l.voice_path] ?? null : null}
    />
  );
}
