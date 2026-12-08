/**
 * Matching bank transfers to orders. Pure functions, no imports: used by the admin server actions,
 * the admin import screen and the unit tests (tests/match.test.mjs).
 */

/** Cyrillic letters that look like Latin ones, as people type them on a Mongolian keyboard. */
const LOOKALIKE: Record<string, string> = {
  А: 'A', В: 'B', Е: 'E', К: 'K', М: 'M', Н: 'H', О: 'O', Р: 'P', С: 'C', Т: 'T', Х: 'X', У: 'Y', Ү: 'Y', І: 'I',
  а: 'A', в: 'B', е: 'E', к: 'K', м: 'M', н: 'H', о: 'O', р: 'P', с: 'C', т: 'T', х: 'X', у: 'Y', ү: 'Y', і: 'I'
};

/** Upper-case Latin, Cyrillic look-alikes converted, full-width digits made plain. */
export function normalizeText(s: string): string {
  return s.normalize('NFKC').replace(/[А-яЁёҮүӨөІі]/g, ch => LOOKALIKE[ch] ?? ch).toUpperCase();
}

const SIX = /(?<!\d)\d{6}(?!\d)/g;
const HT = /HT[\s\-–—_.]*([2-9A-HJ-NP-Z]{5})(?![A-Z0-9])/g;

/**
 * Every code the description could contain, most literal first:
 * 6-digit payment codes ("482913", "482 913", "48-29-13", "код482913") and old HT-XXXXX order codes.
 */
export function codeCandidates(description: string): string[] {
  const s = normalizeText(description);
  const out = new Set<string>();
  for (const m of s.matchAll(HT)) out.add('HT-' + m[1]);
  const compact = s.replace(/[\s\-–—_.,/:#№]+/g, '');
  const passes = [
    s,                                                   // as written
    compact,                                             // spaces, dashes and separators removed
    compact.replace(/(?<=\d)O|O(?=\d)/g, '0'),           // letter O typed for zero next to digits
    compact.replace(/[A-Z]+/g, ' '),                     // letters removed, keeping a break where they were
    compact.replace(/[A-Z]+/g, '')                       // letters removed entirely
  ];
  for (const p of passes) for (const m of p.matchAll(SIX)) out.add(m[0]);
  return [...out];
}

/** "24,917", "24 917.00", "24917,00", 24917 → 24917. Outgoing (negative) and empty values → null. */
export function parseAmount(raw: unknown): number | null {
  if (typeof raw === 'number') return Number.isFinite(raw) && raw > 0 ? Math.round(raw) : null;
  if (typeof raw !== 'string') return null;
  let s = raw.replace(/[\s ₮]|MNT|ТӨГ|төг/gi, '');
  if (!s || /^-|^\(.*\)$/.test(s)) return null;
  s = s.replace(/^\+/, '');
  const lastDot = s.lastIndexOf('.'), lastComma = s.lastIndexOf(',');
  if (lastDot >= 0 && lastComma >= 0) {
    // Whichever comes last is the decimal mark.
    s = lastDot > lastComma ? s.replace(/,/g, '') : s.replace(/\./g, '').replace(',', '.');
  } else if (lastComma >= 0) {
    // "24,917" is thousands; "24917,5" is a decimal.
    s = /,\d{3}$/.test(s) ? s.replace(/,/g, '') : s.replace(',', '.');
  } else if (/\.\d{3}$/.test(s) && (s.match(/\./g) ?? []).length > 1) {
    s = s.replace(/\./g, '');
  }
  if (!/^\d+(\.\d+)?$/.test(s)) return null;
  const n = Math.round(Number(s));
  return n > 0 ? n : null;
}

/** What the admin search box was given: a payment code, an order code, an amount, or several at once. */
export function parseQuery(q: string): { codes: string[]; amount: number | null } {
  const codes = codeCandidates(q);
  const compact = normalizeText(q).replace(/[\s,.₮]|MNT/g, '');
  const amount = /^\d{3,7}$/.test(compact) ? Number(compact) : null;
  return { codes, amount };
}

export type OpenOrder = { id: string; code: string; payment_code: string | null; amount_mnt: number };
export type Txn = { key: string; amount: number; description: string; usedBy?: string | null };
export type MatchKind = 'ready' | 'check' | 'probable' | 'unmatched' | 'used';
export type Match = { kind: MatchKind; orderId: string | null; why: string };

/** One transfer against the open orders. */
export function classify(t: Txn, open: OpenOrder[]): Match {
  if (t.usedBy) return { kind: 'used', orderId: t.usedBy, why: 'Already used for an order' };
  const cands = new Set(codeCandidates(t.description));
  const byCode = open.filter(o => (o.payment_code && cands.has(o.payment_code)) || cands.has(o.code));
  if (byCode.length === 1) {
    const o = byCode[0];
    return o.amount_mnt === t.amount
      ? { kind: 'ready', orderId: o.id, why: 'Code and amount match' }
      : { kind: 'check', orderId: o.id, why: `Code matches; amount ${t.amount} ≠ expected ${o.amount_mnt}` };
  }
  if (byCode.length > 1) return { kind: 'check', orderId: null, why: 'Description contains codes of several orders' };
  const byAmount = open.filter(o => o.amount_mnt === t.amount);
  if (byAmount.length === 1) return { kind: 'probable', orderId: byAmount[0].id, why: 'No code; amount equals this order’s unique amount' };
  return { kind: 'unmatched', orderId: null, why: byAmount.length > 1 ? 'No code; several orders have this amount' : 'No code and no order with this amount' };
}

/** A whole statement. Two transfers pointing at the same order are both sent to "check". */
export function classifyAll(txns: Txn[], open: OpenOrder[]): Match[] {
  const res = txns.map(t => classify(t, open));
  const count = new Map<string, number>();
  for (const m of res) if (m.orderId && (m.kind === 'ready' || m.kind === 'probable' || m.kind === 'check')) count.set(m.orderId, (count.get(m.orderId) ?? 0) + 1);
  return res.map(m => m.orderId && m.kind !== 'used' && (count.get(m.orderId) ?? 0) > 1
    ? { kind: 'check', orderId: m.orderId, why: 'Several transfers in this statement point at the same order' }
    : m);
}
