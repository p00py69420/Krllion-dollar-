import type { Metadata } from 'next';
import Link from 'next/link';
import { isAdmin } from '@/lib/admin-auth';
import { db } from '@/lib/server';
import { logout } from './actions';

export const metadata: Metadata = { title: 'Admin', robots: { index: false, follow: false } };

/** Admin chrome: links, plus how many customers said "I've transferred" and are waiting for a check. */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await isAdmin();
  const fresh = admin ? (await db().from('orders').select('id', { count: 'exact', head: true }).eq('status', 'payment_claimed')).count ?? 0 : 0;
  return (
    <div className="min-h-dvh bg-surface-soft">
      {admin && (
        <nav aria-label="Admin" className="border-b border-hairline bg-canvas">
          <div className="mx-auto flex max-w-[1000px] flex-wrap items-center gap-2 px-4 py-2 text-small">
            <Link href="/admin?s=payment_claimed" className="pill">
              Захиалга{fresh > 0 && <span className="ml-2 rounded-pill bg-accent px-2 py-0.5 font-semibold text-canvas" aria-label={`${fresh} new`}>{fresh} шинэ</span>}
            </Link>
            <Link href="/admin/payments" className="pill">Төлбөр</Link>
            <Link href="/admin/production" className="pill">Production</Link>
            <Link href="/admin/keepsakes" className="pill">Keepsakes</Link>
            <Link href="/admin/settings" className="pill">Үнэ ба тохиргоо</Link>
            <form action={logout} className="ml-auto"><button className="btn-text">Гарах</button></form>
          </div>
        </nav>
      )}
      {children}
    </div>
  );
}
