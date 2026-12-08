import Link from 'next/link';
import { redirect } from 'next/navigation';
import { isAdmin } from '@/lib/admin-auth';
import { listProducts } from '@/lib/keepsake';
import { ProductEditor } from './ProductEditor';

export const dynamic = 'force-dynamic';

export default async function KeepsakeSettings() {
  if (!(await isAdmin())) redirect('/admin');
  const products = await listProducts(true);
  return (
    <main className="mx-auto max-w-[1000px] px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-display-lg font-semibold">Keepsake settings</h1>
        <nav className="flex gap-2"><Link href="/admin" className="btn-secondary h-11">Orders</Link><Link href="/admin/production" className="btn-secondary h-11">Production</Link></nav>
      </div>
      <p className="mt-2 text-small text-muted">Shapes and colours. The price and delivery fee are in <Link className="underline" href="/admin/settings">settings</Link> (one price for every shape).</p>
      <div className="mt-6 grid gap-6">
        {products.map(p => <ProductEditor key={p.id} product={p} />)}
      </div>
    </main>
  );
}
