'use client';
import { useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

/** Never a blank page: say what happened and what to do, in both languages. */
export type RouteErrorProps = { error: Error & { digest?: string }; reset: () => void };

export default function RouteError({ error, reset }: RouteErrorProps) {
  useEffect(() => { console.error('[page error]', error.digest ?? error.message); }, [error]);
  const path = usePathname();
  const code = path.match(/HT-[2-9A-HJ-NP-Z]{5}/)?.[0] ?? null;
  return (
    <main className="mx-auto max-w-[560px] px-6 py-16">
      <h1 className="text-display-lg font-semibold">Ямар нэг зүйл буруу боллоо</h1>
      <p className="mt-2 text-body">Хуудсыг дахин ачаална уу. Дахиад гарвал Messenger-ээр бичээрэй, захиалгын кодоо хамт илгээгээрэй.</p>
      <p className="mt-4 text-body text-muted" lang="en">Something went wrong. Try again. If it keeps happening, message us on Messenger with your order code.</p>
      {(code || error.digest) && <p className="mt-4 text-small text-muted">{code ? `Код / Code: ${code}` : ''} {error.digest ? `Ref: ${error.digest}` : ''}</p>}
      <div className="mt-6 flex gap-3">
        <button type="button" className="btn-primary" onClick={() => reset()}>Дахин оролдох / Try again</button>
        <Link href="/" className="btn-secondary">Нүүр / Home</Link>
      </div>
      {process.env.NEXT_PUBLIC_MESSENGER_URL && <a className="btn-text mt-4" href={process.env.NEXT_PUBLIC_MESSENGER_URL} target="_blank" rel="noopener noreferrer">Messenger</a>}
    </main>
  );
}
