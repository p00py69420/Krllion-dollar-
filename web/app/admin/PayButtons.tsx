'use client';
import { useActionState } from 'react';
import type { CustomerNotice } from '@/lib/notify';
import { confirmAction, confirmAllReadyAction, rejectAction, type PayState } from './actions';

const NOTICE: Record<CustomerNotice, string> = {
  email_sent: 'Имэйл илгээсэн ✓',
  no_email: 'Имэйлгүй, Messenger-ээр мэдэгдээрэй',
  email_failed: 'Имэйл илгээж чадсангүй — Messenger-ээр мэдэгдээрэй'
};
export function NoticeBadge({ notice }: { notice: CustomerNotice | null | undefined }) {
  if (!notice) return null;
  return <span className={`inline-block rounded-pill px-2 py-0.5 text-caption font-semibold ${notice === 'email_sent' ? 'bg-surface-strong' : 'bg-accent/15 text-ink'}`}>{NOTICE[notice]}</span>;
}
function Result({ s }: { s: PayState }) {
  if (!s) return null;
  return (
    <p role="status" className={`text-small ${s.ok ? 'text-ink' : 'text-error'}`}>
      {s.msg} {s.notice && <NoticeBadge notice={s.notice} />}
    </p>
  );
}

/** "Mark as paid". With txnKey the bank transfer is claimed in the same step, so it can't pay a second order. */
export function ConfirmButton({ id, txnKey, label = 'Төлөгдсөн ✅' }: { id: string; txnKey?: string; label?: string }) {
  const [s, action, pending] = useActionState(confirmAction, null);
  return (
    <form action={action} className="grid gap-1">
      <input type="hidden" name="id" value={id} />
      {txnKey && <input type="hidden" name="txnKey" value={txnKey} />}
      {!s?.ok && <button className="btn-primary h-11" disabled={pending}>{pending ? '…' : label}</button>}
      <Result s={s} />
    </form>
  );
}

export function RejectBox({ id }: { id: string }) {
  const [s, action, pending] = useActionState(rejectAction, null);
  if (s?.ok) return <Result s={s} />;
  return (
    <form action={action} className="flex flex-wrap items-start gap-2">
      <input type="hidden" name="id" value={id} />
      <input name="reason" className="field h-11 w-56" placeholder="Шалтгаан (харилцагчид харагдана)" maxLength={300} />
      <button className="btn-secondary h-11" disabled={pending}>Цуцлах</button>
      <Result s={s} />
    </form>
  );
}

export function ConfirmAllButton({ count }: { count: number }) {
  const [s, action, pending] = useActionState(confirmAllReadyAction, null);
  return (
    <form action={action} className="grid gap-1">
      <button className="btn-primary h-11" disabled={pending || count === 0}>{pending ? '…' : `Бүгдийг баталгаажуулах ✅ (${count})`}</button>
      <Result s={s} />
    </form>
  );
}
