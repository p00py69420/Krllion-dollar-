'use client';
import { useState } from 'react';
import { copyText } from '@/lib/client';

/** "Message us on Messenger", on every page. Shows the order code (tap to copy) when there is one. */
export function Messenger({ url, label, code, copyLabel, copiedLabel, inline }: { url: string | null; label: string; code?: string | null; copyLabel?: string; copiedLabel?: string; inline?: boolean }) {
  const [copied, setCopied] = useState(false);
  if (!url) return null;
  const box = inline ? 'flex flex-wrap items-center gap-2' : 'fixed right-4 bottom-4 z-40 flex flex-col items-end gap-2';
  return (
    <div className={box}>
      {code && (
        <button type="button" onClick={async () => { if (await copyText(code)) { setCopied(true); setTimeout(() => setCopied(false), 1600); } }}
          className="h-9 px-3 rounded-pill bg-canvas border border-hairline text-caption font-semibold shadow-float" aria-label={`${copyLabel ?? 'Copy'} ${code}`}>
          {copied ? copiedLabel ?? 'Copied' : code}
        </button>
      )}
      <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 h-12 px-4 rounded-pill bg-ink text-canvas text-small font-semibold shadow-float">
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2C6.4 2 2 6.1 2 11.4c0 2.9 1.4 5.4 3.6 7.1V22l3.3-1.8c.9.3 2 .4 3.1.4 5.6 0 10-4.1 10-9.3S17.6 2 12 2zm1 12.5-2.6-2.7-4.9 2.7 5.4-5.7 2.6 2.7 4.8-2.7-5.3 5.7z" /></svg>
        {label}
      </a>
    </div>
  );
}
