'use client';
import { useState } from 'react';

/** Submit button that asks once inline (no browser dialogs) when a message is given. */
export function ConfirmButton({ children, message, className }: { children: React.ReactNode; message: string; className?: string }) {
  const [asking, setAsking] = useState(false);
  if (!message) return <button type="submit" className={className}>{children}</button>;
  return asking ? (
    <span className="inline-flex flex-wrap items-center gap-2">
      <span className="text-small">{message}</span>
      <button type="submit" className="btn-primary h-11">{children}</button>
      <button type="button" className="btn-text h-11 text-small" onClick={() => setAsking(false)}>✕</button>
    </span>
  ) : (
    <button type="button" className={className} onClick={() => setAsking(true)}>{children}</button>
  );
}
