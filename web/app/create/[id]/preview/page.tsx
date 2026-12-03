import type { Metadata } from 'next';
import { getLang } from '@/lib/lang';
import { messengerUrl } from '@/lib/env';
import { Preview } from './Preview';

export const metadata: Metadata = { title: { absolute: 'Хайрт' }, robots: { index: false, follow: false } };

export default async function PreviewPage({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }, lang] = await Promise.all([params, getLang()]);
  return <Preview id={id} lang={lang} messenger={messengerUrl()} />;
}
