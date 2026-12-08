import Link from 'next/link';
import { redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { isAdmin } from '@/lib/admin-auth';
import { signedUrls } from '@/lib/server';
import { expireStale, OPEN, type OrderRow } from '@/lib/orders';
import { openOrders, pendingClassified, savedMapping, searchOrders, type Classified, type OpenOrderInfo } from '@/lib/payments/admin';
import type { MatchKind } from '@/lib/payments/match';
import { money, dict } from '@/lib/i18n';
import { ConfirmAllButton, ConfirmButton, NoticeBadge, RejectBox } from '../PayButtons';
import { dismissTxnAction } from '../actions';
import { StatementImport } from './StatementImport';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Payments' };

const GROUPS: { kind: MatchKind; title: string; hint: string }[] = [
  { kind: 'ready', title: '✅ Баталгаажуулахад бэлэн', hint: 'Код ба дүн таарч байна.' },
  { kind: 'check', title: '⚠️ Дүнг шалгах', hint: 'Код олдсон ч дүн өөр, эсвэл нэг захиалгад хэд хэдэн гүйлгээ.' },
  { kind: 'probable', title: '❓ Магадгүй таарсан', hint: 'Код алга, гэхдээ дүн нь яг нэг нээлттэй захиалгын дүнтэй ижил.' },
  { kind: 'unmatched', title: 'Тохироогүй', hint: 'Код ч, дүн ч таарсангүй.' }
];
const fmt = (s: string) => new Date(s).toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Asia/Ulaanbaatar' });

export default async function PaymentsPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  if (!(await isAdmin())) redirect('/admin');
  const q = ((await searchParams).q ?? '').slice(0, 60);
  await expireStale();
  const open = await openOrders();
  const [found, pending, mapping] = await Promise.all([q ? searchOrders(q) : Promise.resolve([]), pendingClassified(open), savedMapping()]);
  const byId = new Map(open.map(o => [o.id, o]));
  const shots = await signedUrls([...found, ...open].map(o => o.screenshot_path ?? ''), 600);
  const ready = pending.filter(t => t.kind === 'ready').length;

  return (
    <main className="mx-auto max-w-[1000px] px-4 py-8 grid gap-8">
      <div>
        <h1 className="text-display-lg font-semibold">Төлбөр тулгах</h1>
        <p className="text-small text-muted">{open.length} нээлттэй захиалга · {pending.length} тулгаагүй гүйлгээ. Төлөгдсөн гэж зөвхөн та товч дарж тэмдэглэнэ.</p>
      </div>

      <section aria-labelledby="search" className="card p-5">
        <h2 id="search" className="text-title font-semibold">Хайх</h2>
        <form className="mt-3 flex gap-2" role="search">
          <input name="q" defaultValue={q} className="field h-11" placeholder="Код (482913), HT-…, эсвэл дүн (24917)" aria-label="Код эсвэл дүн" inputMode="search" />
          <button className="btn-primary h-11">Хайх</button>
        </form>
        {q && (found.length === 0 ? <p className="mt-3 text-small text-muted">Олдсонгүй.</p> : (
          <ul className="mt-4 grid gap-3">{found.map(o => <OrderCard key={o.id} o={o} shot={o.screenshot_path ? shots[o.screenshot_path] : undefined} />)}</ul>
        ))}
      </section>

      <section aria-labelledby="import" className="card p-5">
        <h2 id="import" className="text-title font-semibold">Хуулга оруулах</h2>
        <div className="mt-3"><StatementImport saved={mapping} /></div>
      </section>

      <section aria-labelledby="txns" className="grid gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="txns" className="text-display-sm font-semibold">Гүйлгээнүүд</h2>
          <ConfirmAllButton count={ready} />
        </div>
        {pending.length === 0 && <p className="text-small text-muted">Тулгах гүйлгээ алга. Хуулгаа оруулна уу.</p>}
        {GROUPS.map(g => {
          const list = pending.filter(t => t.kind === g.kind);
          if (!list.length) return null;
          return (
            <div key={g.kind} className="card p-4">
              <h3 className="text-title font-semibold">{g.title} ({list.length})</h3>
              <p className="text-caption text-muted">{g.hint}</p>
              <ul className="mt-3 grid gap-3">{list.map(t => <TxnRow key={t.key} t={t} o={t.orderId ? byId.get(t.orderId) : undefined} shot={t.orderId ? shots[byId.get(t.orderId)?.screenshot_path ?? ''] : undefined} />)}</ul>
            </div>
          );
        })}
      </section>
    </main>
  );
}

function TxnRow({ t, o, shot }: { t: Classified; o?: OpenOrderInfo; shot?: string }) {
  return (
    <li className="grid gap-2 rounded-btn border border-hairline bg-canvas p-3 sm:grid-cols-[1fr_1fr_auto]">
      <div className="text-small">
        <p className="font-semibold tabular-nums">{money(t.amount)}</p>
        <p className="break-words">{t.description || '—'}</p>
        <p className="text-caption text-muted">{t.date ?? ''}{t.ref ? ` · #${t.ref}` : ''} · {t.why}</p>
      </div>
      <div className="text-small">
        {o ? (
          <>
            <p className="font-semibold tabular-nums">{o.payment_code ?? '—'} · {money(o.amount_mnt)} <span className="font-normal text-muted">{o.code}</span></p>
            <p>{o.customer_name} · <a className="underline" href={`tel:${o.phone}`}>{o.phone}</a></p>
            <p className="text-caption text-muted">{dict.mn.orderStatus[o.status]} · {fmt(o.created_at)}{shot ? <> · <a className="underline" href={shot} target="_blank" rel="noreferrer">screenshot</a></> : ''}</p>
          </>
        ) : <p className="text-muted">Захиалга сонгогдоогүй. Дээрх хайлтаар олоод &quot;Төлөгдсөн&quot; дарна уу.</p>}
      </div>
      <div className="flex flex-col items-start gap-2">
        {o && <ConfirmButton id={o.id} txnKey={t.key} label={t.kind === 'ready' ? 'Баталгаажуулах ✅' : 'Энэ захиалга мөн ✅'} />}
        <form action={dismissTxnAction}><input type="hidden" name="txnKey" value={t.key} /><button className="btn-text text-small">Захиалгын төлбөр биш</button></form>
      </div>
    </li>
  );
}

function OrderCard({ o, shot }: { o: OrderRow; shot?: string }) {
  const isOpen = OPEN.includes(o.status);
  return (
    <li className="grid gap-2 rounded-btn border border-hairline bg-canvas p-3 sm:grid-cols-[1fr_auto]">
      <div className="text-small">
        <p className="text-title font-semibold tabular-nums">{o.payment_code ?? '—'} · {money(o.amount_mnt)} <span className="text-small font-normal text-muted">{o.code}</span></p>
        <p>{o.customer_name} · <a className="underline" href={`tel:${o.phone}`}>{o.phone}</a>{o.email ? ` · ${o.email}` : ''}</p>
        <p className="text-caption text-muted">{dict.mn.orderStatus[o.status]} · {fmt(o.created_at)}{o.reviewed_by ? ` · ${o.reviewed_by}` : ''}</p>
        {(o.status === 'paid' || o.status === 'rejected') && <NoticeBadge notice={o.customer_notice} />}
        {shot && <a className="underline text-caption" href={shot} target="_blank" rel="noreferrer">Screenshot</a>}
        {!isOpen && <p className="text-caption"><Link className="underline" href={`/admin?s=${o.status}`}>Жагсаалтад харах</Link></p>}
      </div>
      {isOpen && <div className="grid gap-2"><ConfirmButton id={o.id} /><RejectBox id={o.id} /></div>}
    </li>
  );
}
