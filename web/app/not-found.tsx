import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="mx-auto max-w-[560px] px-6 py-16">
      <h1 className="text-display-lg font-semibold">Энэ хуудас олдсонгүй</h1>
      <p className="mt-2 text-body">Холбоосоо шалгана уу, эсвэл нүүр хуудас руу буцна уу.</p>
      <p className="mt-4 text-body text-muted" lang="en">This page doesn&apos;t exist. Check the link, or go back to the shop.</p>
      <div className="mt-6 flex gap-3"><Link href="/" className="btn-primary">Нүүр / Home</Link><Link href="/find" className="btn-secondary">Захиалгаа олох / Find my order</Link></div>
    </main>
  );
}
