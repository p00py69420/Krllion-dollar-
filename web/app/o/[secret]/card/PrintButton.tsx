'use client';
export function PrintButton({ label }: { label: string }) {
  return <button type="button" className="btn-primary flex-1 h-11" onClick={() => print()}>{label}</button>;
}
