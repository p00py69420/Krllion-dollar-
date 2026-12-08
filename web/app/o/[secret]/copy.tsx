'use client';
import { useState } from 'react';
import { copyText } from '@/lib/client';

export function Copy({ value, label, copied }: { value: string; label: string; copied: string }) {
  const [ok, setOk] = useState(false);
  return (
    <button type="button" className="h-10 shrink-0 px-4 rounded-btn border border-ink text-small font-semibold" aria-label={`${label}: ${value}`}
      onClick={async () => { if (await copyText(value)) { setOk(true); setTimeout(() => setOk(false), 1600); } }}>{ok ? copied : label}</button>
  );
}

/** One labelled value with a copy button. `copyValue` when the copied text differs from the shown one (amount without ₮). */
export function Row({ k, v, copyValue, copy, copied, big }: { k: string; v: string; copyValue?: string; copy: string; copied: string; big?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3 py-3 border-b border-hairline-soft last:border-0">
      <div className="min-w-0"><p className="text-caption text-muted">{k}</p><p className={`${big ? 'text-display-sm' : 'text-title'} font-semibold break-all`}>{v}</p></div>
      <Copy value={copyValue ?? v} label={copy} copied={copied} />
    </div>
  );
}
