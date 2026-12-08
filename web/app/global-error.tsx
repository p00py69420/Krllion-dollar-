'use client';
import './globals.css';

/** Last resort when the root layout itself fails: no fonts, no header, still both languages. */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="mn">
      <body>
        <main className="mx-auto max-w-[560px] px-6 py-16">
          <h1 className="text-display-lg font-semibold">Ямар нэг зүйл буруу боллоо</h1>
          <p className="mt-4 text-body text-muted" lang="en">Something went wrong. Please try again.</p>
          {error.digest && <p className="mt-4 text-small text-muted">Ref: {error.digest}</p>}
          <button type="button" className="btn-primary mt-6" onClick={() => reset()}>Дахин оролдох / Try again</button>
        </main>
      </body>
    </html>
  );
}
