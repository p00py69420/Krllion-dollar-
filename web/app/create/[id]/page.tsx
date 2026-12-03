import type { Metadata } from 'next';
import { Header } from '@/components/shop/Header';
import { Footer } from '@/components/shop/Footer';
import { getLang } from '@/lib/lang';
import { Editor } from './Editor';

export const metadata: Metadata = { title: { absolute: 'Хайрт' }, robots: { index: false, follow: false } };

export default async function CreatePage({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }, lang] = await Promise.all([params, getLang()]);
  return (
    <>
      <Header />
      <main><Editor id={id} lang={lang} /></main>
      <Footer lang={lang} />
    </>
  );
}
