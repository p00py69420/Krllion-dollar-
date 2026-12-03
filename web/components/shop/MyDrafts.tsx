'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { listDrafts, listOrders } from '@/lib/client';

/** Drafts and orders started in this browser. Nothing is shown to anyone else. */
export function MyDrafts({ title, cont, ordersTitle }: { title: string; cont: string; ordersTitle: string }) {
  const [drafts, setDrafts] = useState<ReturnType<typeof listDrafts>>([]);
  const [orders, setOrders] = useState<ReturnType<typeof listOrders>>([]);
  useEffect(() => { setDrafts(listDrafts()); setOrders(listOrders()); }, []);
  if (!drafts.length && !orders.length) return null;
  return (
    <section className="py-8 border-t border-hairline" aria-labelledby="mine">
      <h2 id="mine" className="text-title font-semibold">{title}</h2>
      <ul className="mt-3 flex gap-3 overflow-x-auto pb-2">
        {drafts.slice(0, 6).map(d => (
          <li key={d.id}><Link href={`/create/${d.id}`} className="pill">{d.recipient || d.slug} · {cont}</Link></li>
        ))}
        {orders.slice(0, 6).map(o => (
          <li key={o.code}><Link href={`/o/${o.secret}`} className="pill">{ordersTitle} {o.code}</Link></li>
        ))}
      </ul>
    </section>
  );
}
