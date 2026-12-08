'use client';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import type { Lang } from '@/lib/types';
import { t } from '@/lib/i18n';

/**
 * Mongolian-friendly date (and time) picker: shows 2026.12.25 19:00, Monday-first calendar, MN/EN labels.
 * Times are Ulaanbaatar time (+08:00) whatever the phone's own time zone is.
 * mode "datetime" → value is an ISO string with +08:00; mode "date" → value is YYYY-MM-DD.
 */
type Props = {
  value: string | null; onChange: (v: string | null) => void; lang: Lang;
  mode?: 'datetime' | 'date'; noPast?: boolean; label: string; hint?: string;
};

const pad = (n: number) => String(n).padStart(2, '0');
const UB = 8 * 3600_000;
/** Parts of a value in Ulaanbaatar time. */
function partsOf(v: string | null, mode: 'datetime' | 'date') {
  if (!v) return null;
  if (mode === 'date') { const m = v.match(/^(\d{4})-(\d{2})-(\d{2})$/); return m ? { y: +m[1], mo: +m[2] - 1, d: +m[3], h: 0, mi: 0 } : null; }
  const ms = Date.parse(v);
  if (isNaN(ms)) return null;
  const u = new Date(ms + UB);
  return { y: u.getUTCFullYear(), mo: u.getUTCMonth(), d: u.getUTCDate(), h: u.getUTCHours(), mi: u.getUTCMinutes() };
}
const todayUB = () => { const u = new Date(Date.now() + UB); return { y: u.getUTCFullYear(), mo: u.getUTCMonth(), d: u.getUTCDate() }; };
const key = (y: number, mo: number, d: number) => `${y}-${pad(mo + 1)}-${pad(d)}`;
export const formatMn = (v: string | null, mode: 'datetime' | 'date' = 'datetime') => {
  const p = partsOf(v, mode);
  return p ? `${p.y}.${pad(p.mo + 1)}.${pad(p.d)}${mode === 'datetime' ? ` ${pad(p.h)}:${pad(p.mi)}` : ''}` : '';
};

export function DateTimePicker({ value, onChange, lang, mode = 'datetime', noPast = false, label, hint }: Props) {
  const d = t(lang);
  const id = useId();
  const now = todayUB();
  const cur = partsOf(value, mode);
  const [open, setOpen] = useState(false);
  const [view, setView] = useState({ y: cur?.y ?? now.y, mo: cur?.mo ?? now.mo });
  const [sel, setSel] = useState<{ y: number; mo: number; d: number } | null>(cur ? { y: cur.y, mo: cur.mo, d: cur.d } : null);
  const [time, setTime] = useState({ h: cur?.h ?? 19, mi: cur ? cur.mi - (cur.mi % 5) : 0 });
  const box = useRef<HTMLDivElement>(null);
  const todayKey = key(now.y, now.mo, now.d);

  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    const out = (e: PointerEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('keydown', esc);
    document.addEventListener('pointerdown', out);
    return () => { document.removeEventListener('keydown', esc); document.removeEventListener('pointerdown', out); };
  }, [open]);

  // Monday-first grid: leading blanks, then the days of the month.
  const cells = useMemo(() => {
    const first = new Date(Date.UTC(view.y, view.mo, 1)).getUTCDay(); // 0 = Sunday
    const lead = (first + 6) % 7;
    const days = new Date(Date.UTC(view.y, view.mo + 1, 0)).getUTCDate();
    return [...Array(lead).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)] as (number | null)[];
  }, [view]);

  const commit = (s: { y: number; mo: number; d: number } | null, tm = time) => {
    if (!s) { onChange(null); return; }
    if (mode === 'date') onChange(key(s.y, s.mo, s.d));
    else onChange(`${key(s.y, s.mo, s.d)}T${pad(tm.h)}:${pad(tm.mi)}:00+08:00`);
  };
  const pick = (day: number) => {
    const s = { y: view.y, mo: view.mo, d: day };
    setSel(s);
    commit(s);
    if (mode === 'date') setOpen(false);
  };
  const shift = (n: number) => setView(v => { const m = v.mo + n; return { y: v.y + Math.floor(m / 12), mo: ((m % 12) + 12) % 12 }; });
  const pastMonth = noPast && (view.y < now.y || (view.y === now.y && view.mo <= now.mo));
  const shown = formatMn(value, mode);

  return (
    <div ref={box} className="relative">
      <label className="label" htmlFor={id}>{label}</label>
      <button id={id} type="button" className="field flex items-center justify-between text-left" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(o => !o)}>
        <span className={shown ? 'tabular-nums' : 'text-muted'}>{shown || (mode === 'date' ? '2024.05.14' : '2026.12.25 19:00')}</span>
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2" fill="none" stroke="currentColor" strokeWidth="1.8" /><path d="M3 10h18M8 3v4M16 3v4" stroke="currentColor" strokeWidth="1.8" /></svg>
      </button>
      {hint && <p className="mt-1 text-caption text-muted">{hint}</p>}

      {open && (
        <div role="dialog" aria-label={d.pickDate} className="absolute left-0 right-0 z-40 mt-2 max-w-[360px] rounded-card border border-hairline bg-canvas p-3 shadow-float">
          <div className="flex items-center justify-between">
            <button type="button" className="h-11 w-11 rounded-pill disabled:opacity-30" aria-label={d.prevMonth} disabled={pastMonth} onClick={() => shift(-1)}>‹</button>
            <p className="text-title font-semibold" aria-live="polite">{view.y} · {d.months[view.mo]}</p>
            <button type="button" className="h-11 w-11 rounded-pill" aria-label={d.nextMonth} onClick={() => shift(1)}>›</button>
          </div>
          <div className="mt-1 grid grid-cols-7 text-center text-caption text-muted" aria-hidden="true">{d.weekdays.map(w => <span key={w} className="py-1">{w}</span>)}</div>
          <div className="grid grid-cols-7 gap-1" role="grid">
            {cells.map((day, i) => {
              if (!day) return <span key={'b' + i} />;
              const k = key(view.y, view.mo, day);
              const disabled = noPast && k < todayKey;
              const isSel = !!sel && key(sel.y, sel.mo, sel.d) === k;
              return (
                <button key={k} type="button" disabled={disabled} aria-pressed={isSel} aria-label={`${view.y}.${pad(view.mo + 1)}.${pad(day)}`}
                  onClick={() => pick(day)}
                  className={`h-10 rounded-pill text-small tabular-nums ${isSel ? 'bg-accent text-canvas font-semibold' : k === todayKey ? 'border border-ink' : ''} disabled:opacity-25`}>
                  {day}
                </button>
              );
            })}
          </div>
          {mode === 'datetime' && (
            <div className="mt-3 flex items-center gap-2 border-t border-hairline pt-3">
              <span className="text-small text-muted">{d.pickTime}</span>
              <select className="field h-10 w-auto" aria-label={d.pickTime} value={time.h} onChange={e => { const tm = { ...time, h: +e.target.value }; setTime(tm); commit(sel, tm); }}>
                {Array.from({ length: 24 }, (_, h) => <option key={h} value={h}>{pad(h)}</option>)}
              </select>
              <span aria-hidden="true">:</span>
              <select className="field h-10 w-auto" aria-label={d.pickTime} value={time.mi} onChange={e => { const tm = { ...time, mi: +e.target.value }; setTime(tm); commit(sel, tm); }}>
                {Array.from({ length: 12 }, (_, i) => i * 5).map(m => <option key={m} value={m}>{pad(m)}</option>)}
              </select>
            </div>
          )}
          <div className="mt-3 flex justify-between">
            <button type="button" className="btn-text text-small" onClick={() => { setSel(null); commit(null); setOpen(false); }}>{d.clearDate}</button>
            <button type="button" className="btn-primary h-10" onClick={() => setOpen(false)}>{d.done}</button>
          </div>
        </div>
      )}
    </div>
  );
}
