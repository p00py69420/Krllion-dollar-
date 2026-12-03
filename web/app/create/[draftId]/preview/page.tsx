import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { getUser } from '@/lib/supabase/server';
import { buildLetterView } from '@/lib/letters';
import { getLang } from '@/lib/lang';
import { t } from '@/lib/i18n';
import type { LetterRow, Template } from '@/lib/types';
import { LetterExperience } from '@/components/letter/LetterExperience';

export const metadata = { title: 'Урьдчилан үзэх / Preview', robots: { index: false } };
export const dynamic = 'force-dynamic';

/** Exactly what the recipient will see, with a Preview ribbon. Uses the sender's own access. */
export default async function Preview({ params }: { params: Promise<{ draftId: string }> }) {
  const { draftId } = await params;
  const { supabase, user } = await getUser();
  if (!user) redirect(`/login?next=/create/${draftId}/preview`);
  const { data } = await supabase.from('letters')
    .select('id, sender_id, template_id, lang, recipient_name, signature, body, flower, light, paper, unlock_at, voice_path, status, paid_at, opened_at, created_at, updated_at, templates(*)')
    .eq('id', draftId).maybeSingle();
  if (!data) notFound();
  const { templates, ...letter } = data as unknown as LetterRow & { templates: Template };
  const view = await buildLetterView(supabase, letter as LetterRow, templates);
  const d = t(await getLang());
  return (
    <main lang={view.lang}>
      <LetterExperience view={{ ...view, replied: false }} mode="preview" />
      <Link href={`/create/${draftId}`} className="fixed left-4 top-4 z-40 inline-flex h-11 items-center rounded-pill bg-white px-4 text-small font-semibold text-ink shadow-float">← {d.backToEditor}</Link>
    </main>
  );
}
