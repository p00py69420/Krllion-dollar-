import { notFound, redirect } from 'next/navigation';
import { getUser } from '@/lib/supabase/server';
import { getLang } from '@/lib/lang';
import type { Template } from '@/lib/types';
import { Card } from './Card';

export const metadata = { title: 'Карт / Card', robots: { index: false } };
export const dynamic = 'force-dynamic';

/** Printable A6 card. The link token travels in the URL fragment, so it never reaches this server. */
export default async function CardPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, user } = await getUser();
  if (!user) redirect(`/login?next=/letters`);
  const { data } = await supabase.from('letters').select('id, recipient_name, lang, flower, light, paper, templates(slug)').eq('id', id).maybeSingle();
  if (!data) notFound();
  const tpl = data.templates as unknown as Pick<Template, 'slug'>;
  return <Card slug={tpl.slug} name={data.recipient_name} letterLang={data.lang} uiLang={await getLang()} flower={data.flower} light={data.light} paper={data.paper} />;
}
