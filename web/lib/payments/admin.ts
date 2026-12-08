import 'server-only';
import { createHash } from 'crypto';
import { db } from '../server';
import { OPEN, type OrderRow } from '../orders';
import { classifyAll, normalizeText, parseQuery, type Match, type OpenOrder } from './match';
import type { ColumnMappingT } from '../validation';

const sha = (s: string) => createHash('sha256').update(s).digest('hex');

/** Same transfer → same key: the bank's transaction ID when there is one, else date + amount + description. */
export function txnKeyOf(r: { ref: string; date: string; amount: number; description: string }) {
  return r.ref ? 'ref:' + sha(r.ref.trim()) : 'h:' + sha(`${r.date.trim()}|${r.amount}|${normalizeText(r.description).replace(/\s+/g, ' ').trim()}`);
}

/** Store a statement's incoming transfers. Rows already stored (same key) are skipped, so re-importing changes nothing. */
export async function importStatement(rows: { ref: string; date: string; amount: number; description: string }[]) {
  const unique = new Map<string, (typeof rows)[number]>();
  for (const r of rows) unique.set(txnKeyOf(r), r);
  const keys = [...unique.keys()];
  const known = new Set<string>();
  for (let i = 0; i < keys.length; i += 500) {
    const { data } = await db().from('bank_transactions').select('txn_key').in('txn_key', keys.slice(i, i + 500));
    for (const x of data ?? []) known.add(x.txn_key as string);
  }
  const fresh = keys.filter(k => !known.has(k)).map(k => {
    const r = unique.get(k)!;
    return { txn_key: k, txn_ref: r.ref || null, txn_date: r.date || null, amount_mnt: r.amount, description: r.description };
  });
  for (let i = 0; i < fresh.length; i += 500) {
    const { error } = await db().from('bank_transactions').upsert(fresh.slice(i, i + 500), { onConflict: 'txn_key', ignoreDuplicates: true });
    if (error) throw new Error(error.message);
  }
  return { added: fresh.length, duplicates: rows.length - fresh.length };
}

export type OpenOrderInfo = OpenOrder & Pick<OrderRow, 'customer_name' | 'phone' | 'status' | 'screenshot_path' | 'created_at' | 'email'>;
export type PendingTxn = { key: string; ref: string | null; date: string | null; amount: number; description: string; importedAt: string };
export type Classified = PendingTxn & Match;

export async function openOrders(): Promise<OpenOrderInfo[]> {
  const { data } = await db().from('orders')
    .select('id, code, payment_code, amount_mnt, customer_name, phone, status, screenshot_path, created_at, email')
    .in('status', OPEN).order('created_at', { ascending: false }).limit(1000);
  return (data ?? []) as OpenOrderInfo[];
}

/** Imported transfers not yet used for an order nor dismissed (last 60 days), classified against open orders. */
export async function pendingClassified(open: OpenOrderInfo[]): Promise<Classified[]> {
  const since = new Date(Date.now() - 60 * 86400_000).toISOString();
  const { data } = await db().from('bank_transactions')
    .select('txn_key, txn_ref, txn_date, amount_mnt, description, imported_at')
    .is('order_id', null).is('dismissed_at', null).gte('imported_at', since)
    .order('imported_at', { ascending: false }).limit(500);
  const txns: PendingTxn[] = (data ?? []).map(t => ({ key: t.txn_key, ref: t.txn_ref, date: t.txn_date, amount: t.amount_mnt, description: t.description, importedAt: t.imported_at }));
  const matches = classifyAll(txns.map(t => ({ key: t.key, amount: t.amount, description: t.description })), open);
  return txns.map((t, i) => ({ ...t, ...matches[i] }));
}

/** Admin search box: payment code, order code, or amount → orders of any status, newest first. */
export async function searchOrders(q: string) {
  const { codes, amount } = parseQuery(q);
  const six = codes.filter(c => /^\d{6}$/.test(c));
  const ht = codes.filter(c => c.startsWith('HT-'));
  const ors = [
    ...(six.length ? [`payment_code.in.(${six.join(',')})`] : []),
    ...(ht.length ? [`code.in.(${ht.join(',')})`] : []),
    ...(amount ? [`amount_mnt.eq.${amount}`] : [])
  ];
  if (!ors.length) return [];
  const { data } = await db().from('orders').select('*').or(ors.join(',')).order('created_at', { ascending: false }).limit(20);
  return (data ?? []) as OrderRow[];
}

const MAPPING_KEY = 'bank_import_mapping';
export async function savedMapping(): Promise<ColumnMappingT | null> {
  const { data } = await db().from('settings').select('value').eq('key', MAPPING_KEY).maybeSingle();
  return (data?.value as ColumnMappingT | undefined) ?? null;
}
export async function saveMapping(m: ColumnMappingT) {
  await db().from('settings').upsert({ key: MAPPING_KEY, value: m, updated_at: new Date().toISOString() });
}
