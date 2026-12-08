// Unit tests for bank-transfer matching. Run: node tests/match.test.mjs (Node 22.18+ strips TS types).
import { codeCandidates, parseAmount, parseQuery, classify, classifyAll } from '../lib/payments/match.ts';

let fails = 0;
const eq = (name, got, want) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) fails++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : `  — got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`}`);
};
const has = (name, list, x) => eq(name, list.includes(x), true);

// Codes
has('plain code', codeCandidates('482913'), '482913');
has('code inside text', codeCandidates('Хайрт 482913 захидал'), '482913');
has('code with spaces', codeCandidates('482 913'), '482913');
has('code with dashes', codeCandidates('48-29-13'), '482913');
has('code glued to Cyrillic word', codeCandidates('код482913'), '482913');
has('Cyrillic О typed for zero', codeCandidates('48291О'), '482910');
has('old HT code, Cyrillic Н and Т', codeCandidates('НТ-AB2CD'), 'HT-AB2CD');
has('old HT code without dash', codeCandidates('ht ab2cd'), 'HT-AB2CD');
eq('7-digit number is not a code', codeCandidates('4829131').includes('482913'), false);
eq('empty', codeCandidates(''), []);

// Amounts
eq('amount with comma', parseAmount('24,917'), 24917);
eq('amount with decimals', parseAmount('24,917.00'), 24917);
eq('amount European', parseAmount('24.917,00'), 24917);
eq('amount with space and ₮', parseAmount('24 917 ₮'), 24917);
eq('amount number', parseAmount(24917), 24917);
eq('negative is outgoing', parseAmount('-24917'), null);
eq('blank', parseAmount(''), null);

// Search query
eq('query code', parseQuery('482913').codes.includes('482913'), true);
eq('query amount', parseQuery('24,917').amount, 24917);

// Classification
const open = [
  { id: 'a', code: 'HT-AAAAA', payment_code: '482913', amount_mnt: 24917 },
  { id: 'b', code: 'HT-BBBBB', payment_code: '111222', amount_mnt: 24950 },
  { id: 'c', code: 'HT-CCCCC', payment_code: '333444', amount_mnt: 30010 },
  { id: 'd', code: 'HT-DDDDD', payment_code: '555666', amount_mnt: 30010 }
];
eq('code + amount → ready', classify({ key: '1', amount: 24917, description: 'ХАЙРТ 482913' }, open).kind, 'ready');
eq('code, wrong amount → check', classify({ key: '2', amount: 25000, description: '482913' }, open).kind, 'check');
eq('no code, unique amount → probable', classify({ key: '3', amount: 24950, description: 'бэлэг' }, open), { kind: 'probable', orderId: 'b', why: 'No code; amount equals this order’s unique amount' });
eq('no code, shared amount → unmatched', classify({ key: '4', amount: 30010, description: '' }, open).kind, 'unmatched');
eq('nothing → unmatched', classify({ key: '5', amount: 1000, description: 'хоол' }, open).kind, 'unmatched');
eq('already used', classify({ key: '6', amount: 24917, description: '482913', usedBy: 'a' }, open).kind, 'used');
eq('two codes → check', classify({ key: '7', amount: 24917, description: '482913 111222' }, open).kind, 'check');
eq('two transfers for one order → both check', classifyAll([
  { key: '8', amount: 24917, description: '482913' },
  { key: '9', amount: 24917, description: '482 913' }
], open).map(m => m.kind), ['check', 'check']);

if (fails) { console.log(`\n${fails} failed`); process.exitCode = 1; } else console.log('\nAll passed');
