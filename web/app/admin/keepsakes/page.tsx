import Link from 'next/link';
import { redirect } from 'next/navigation';
import { isAdmin } from '@/lib/admin-auth';
import { deliveryPrice, listProducts } from '@/lib/keepsake';
import { saveDeliveryPrice } from '../actions';
import { ProductEditor } from './ProductEditor';

export const dynamic = 'force-dynamic';

export default async function KeepsakeSettings() {
  if (!(await isAdmin())) redirect('/admin');
  const [products, delivery] = await Promise.all([listProducts(true), deliveryPrice()]);
  return (
    <main className="mx-auto max-w-[1000px] px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-display-lg font-semibold">Keepsake settings</h1>
        <nav className="flex gap-2"><Link href="/admin" className="btn-secondary h-11">Orders</Link><Link href="/admin/production" className="btn-secondary h-11">Production</Link></nav>
      </div>
      <form action={saveDeliveryPrice} className="card mt-6 p-4 flex flex-wrap items-end gap-3">
        <label className="text-small">Ulaanbaatar delivery price (₮)<input name="delivery_price_mnt" type="number" min={0} className="field h-11 mt-1 w-48" defaultValue={delivery} /></label>
        <button className="btn-primary h-11">Save</button>
      </form>
      <div className="mt-6 grid gap-6">
        {products.map(p => <ProductEditor key={p.id} product={p} />)}
      </div>
    </main>
  );
}
