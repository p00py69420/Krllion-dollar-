import { redirect } from 'next/navigation';
import { getUser } from '@/lib/supabase/server';
import { listTemplates } from '@/lib/templates';
import { getLang } from '@/lib/lang';
import { Editor } from '@/components/editor/Editor';

export const metadata = { title: 'Бичих / Write', robots: { index: false } };

/** New letter. Signed-in senders get a saved draft straight away; others write locally until they sign in. */
export default async function NewLetter({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  const [{ supabase, user }, templates, lang] = await Promise.all([getUser(), listTemplates(), getLang()]);
  const slug = (await searchParams).t;
  const tpl = templates.find(x => x.slug === slug) ?? templates[0];
  if (!tpl) throw new Error('No templates found');
  if (user) {
    const { data, error } = await supabase.from('letters').insert({ template_id: tpl.id, lang }).select('id').single();
    if (error || !data) throw new Error('Could not create draft');
    redirect(`/create/${data.id}`);
  }
  return <Editor uiLang={lang} templates={templates} initial={{ template_id: tpl.id, lang }} />;
}
