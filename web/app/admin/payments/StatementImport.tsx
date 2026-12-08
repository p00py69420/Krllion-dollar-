'use client';
import { useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { readStatement } from '@/lib/statement-read';
import { parseAmount } from '@/lib/payments/match';
import type { ColumnMappingT } from '@/lib/validation';
import { importStatementAction, saveMappingAction } from '../actions';

type Field = 'date' | 'amount' | 'description' | 'ref';
const FIELDS: { f: Field; label: string; need: boolean }[] = [
  { f: 'amount', label: 'Орлогын дүн (amount)', need: true },
  { f: 'description', label: 'Гүйлгээний утга (description)', need: true },
  { f: 'date', label: 'Огноо (date)', need: false },
  { f: 'ref', label: 'Гүйлгээний дугаар (transaction ID)', need: false }
];

/** First row (of the first 20) that has the saved header names, else the first row with 3+ filled cells. */
function guessHeader(rows: string[][], saved: ColumnMappingT | null) {
  if (saved) {
    const i = rows.slice(0, 20).findIndex(r => r.includes(saved.amount) && r.includes(saved.description));
    if (i >= 0) return i;
  }
  const i = rows.slice(0, 20).findIndex(r => r.filter(Boolean).length >= 3);
  return Math.max(0, i);
}

/** Upload a bank statement (.xlsx / .csv), map its columns once (remembered), import the incoming transfers. */
export function StatementImport({ saved }: { saved: ColumnMappingT | null }) {
  const router = useRouter();
  const [rows, setRows] = useState<string[][] | null>(null);
  const [headerRow, setHeaderRow] = useState(0);
  const [map, setMap] = useState<Record<Field, string>>({ date: saved?.date ?? '', amount: saved?.amount ?? '', description: saved?.description ?? '', ref: saved?.ref ?? '' });
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  const headers = useMemo(() => (rows?.[headerRow] ?? []).map((h, i) => h || `Column ${i + 1}`), [rows, headerRow]);
  const parsed = useMemo(() => {
    if (!rows || !map.amount || !map.description) return [];
    const at = (f: Field) => (map[f] ? headers.indexOf(map[f]) : -1);
    const [a, d, t, r] = [at('amount'), at('description'), at('date'), at('ref')];
    if (a < 0 || d < 0) return [];
    return rows.slice(headerRow + 1).flatMap(row => {
      const amount = parseAmount(row[a] ?? '');
      return amount ? [{ amount, description: (row[d] ?? '').slice(0, 500), date: t >= 0 ? (row[t] ?? '').slice(0, 40) : '', ref: r >= 0 ? (row[r] ?? '').slice(0, 120) : '' }] : [];
    });
  }, [rows, headerRow, headers, map]);

  const onFile = async (file: File | undefined) => {
    setMsg(null); setRows(null);
    if (!file) return;
    try {
      const r = await readStatement(file);
      if (!r.length) throw new Error('The file is empty.');
      setRows(r);
      setHeaderRow(guessHeader(r, saved));
    } catch (e) { setMsg({ ok: false, text: e instanceof Error ? e.message : 'Could not read the file.' }); }
  };

  const run = () => start(async () => {
    await saveMappingAction({ headerRow, ...map });
    const r = await importStatementAction(parsed.slice(0, 3000));
    setMsg({ ok: r.ok, text: r.msg });
    if (r.ok) { setRows(null); router.refresh(); }
  });

  return (
    <div className="grid gap-4">
      <div>
        <label className="label" htmlFor="stmt">Банкны хуулга (.xlsx, .csv)</label>
        <input id="stmt" type="file" accept=".xlsx,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" className="text-small" onChange={e => onFile(e.target.files?.[0])} />
        <p className="mt-1 text-caption text-muted">Файл таны браузерт уншигдана; зөвхөн дүн, утга, огноо, дугаар серверт очно. Нэг хуулгыг 2 удаа оруулбал юу ч өөрчлөгдөхгүй.</p>
      </div>

      {rows && (
        <div className="grid gap-3 rounded-btn border border-hairline bg-canvas p-4">
          <label className="text-small">Гарчгийн мөр (header row):{' '}
            <select className="field h-10 w-auto" value={headerRow} onChange={e => setHeaderRow(Number(e.target.value))}>
              {rows.slice(0, 20).map((r, i) => <option key={i} value={i}>{i + 1}: {r.filter(Boolean).slice(0, 4).join(' | ').slice(0, 60)}</option>)}
            </select>
          </label>
          <div className="grid gap-2 sm:grid-cols-2">
            {FIELDS.map(({ f, label, need }) => (
              <label key={f} className="text-small">{label}{need ? ' *' : ''}
                <select className="field mt-1 h-10" value={map[f]} onChange={e => setMap(m => ({ ...m, [f]: e.target.value }))}>
                  <option value="">—</option>
                  {headers.map((h, i) => <option key={i} value={h}>{h}</option>)}
                </select>
              </label>
            ))}
          </div>
          <p className="text-small">{parsed.length} орлогын гүйлгээ олдлоо{parsed.length > 3000 ? ' (эхний 3000 нь орно)' : ''}.</p>
          {parsed.length > 0 && (
            <ul className="max-h-40 overflow-y-auto text-caption text-muted">
              {parsed.slice(0, 5).map((p, i) => <li key={i}>{p.date} · {p.amount.toLocaleString('en-US')}₮ · {p.description}</li>)}
            </ul>
          )}
          <button type="button" className="btn-primary h-11" disabled={pending || parsed.length === 0} onClick={run}>{pending ? 'Оруулж байна…' : 'Хуулга оруулах'}</button>
        </div>
      )}
      {msg && <p role="status" className={`text-small ${msg.ok ? '' : 'text-error'}`}>{msg.text}</p>}
    </div>
  );
}
