'use client';
import { useState } from 'react';

export function CopyLink({ url, copyLabel, copiedLabel }: { url: string; copyLabel: string; copiedLabel: string }) {
  const [done, setDone] = useState(false);
  return (
    <div className="mt-4">
      <label htmlFor="link" className="sr-only">Link</label>
      <input id="link" readOnly value={url} className="field text-small" onFocus={e => e.currentTarget.select()} />
      <button type="button" className="btn-secondary mt-3 w-full"
        onClick={async () => { try { await navigator.clipboard.writeText(url); setDone(true); setTimeout(() => setDone(false), 2000); } catch { /* user can select the text */ } }}>
        {done ? copiedLabel : copyLabel}
      </button>
    </div>
  );
}
