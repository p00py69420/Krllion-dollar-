import type { Metadata } from 'next';
import { Header } from '@/components/shop/Header';
import { Footer } from '@/components/shop/Footer';
import { getLang } from '@/lib/lang';
import credits from '@/lib/credits.json';
import { TRACKS, trackCredit } from '@/lib/music';

export const metadata: Metadata = { title: 'Credits' };

export default async function Credits() {
  const lang = await getLang();
  const A = ({ href, children }: { href: string; children: React.ReactNode }) => <a className="underline underline-offset-4 break-all" href={href} target="_blank" rel="noopener noreferrer">{children}</a>;
  return (
    <>
      <Header />
      <main className="mx-auto max-w-[760px] px-6 py-10 text-body">
        <h1 className="text-display-lg font-semibold">Credits</h1>
        <p className="mt-2 text-muted">Only CC0, public domain and permissively licensed work is used.</p>
        <h2 className="mt-8 text-title font-semibold">Botanical plates</h2>
        <ul className="mt-2 grid gap-2">{credits.flowers.map(f => <li key={f.id}>{f.title}, {f.by}. <A href={f.page}>{f.page}</A> ({f.license})</li>)}</ul>
        <h2 className="mt-8 text-title font-semibold">Tables</h2>
        <ul className="mt-2 grid gap-2">{credits.tables.map(t => <li key={t.id}>{t.title}, Poly Haven. <A href={t.page}>{t.page}</A> ({t.license})</li>)}</ul>
        <h2 className="mt-8 text-title font-semibold">Music</h2>
        <p className="mt-2 text-small text-muted">Background music inside letters. Played only in the letter, never offered as a download.</p>
        <ul className="mt-2 grid gap-2">{TRACKS.map(t => <li key={t.id}>{trackCredit(t)}. <A href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</A></li>)}</ul>
        <h2 className="mt-8 text-title font-semibold">Drawn for Хайрт</h2>
        <ul className="mt-2 grid gap-2">{credits.original.map(o => <li key={o.name}>{o.name}</li>)}</ul>
        <h2 className="mt-8 text-title font-semibold">Libraries and fonts</h2>
        <ul className="mt-2 grid gap-2">{credits.libraries.map(l => <li key={l.name}><A href={l.url}>{l.name}</A>: {l.license}</li>)}</ul>
      </main>
      <Footer lang={lang} />
    </>
  );
}
