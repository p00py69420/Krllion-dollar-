import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { db } from '@/lib/server';
import { grantCookieName, grantValid } from '@/lib/token';
import { letterByToken } from '@/lib/letter';
import { buildView } from '@/lib/view';
import { letterText } from '@/lib/i18n';
import { RecipientLetter, PasswordGate, Countdown, GateShell } from './parts';

export const dynamic = 'force-dynamic';
// Nothing about the letter goes into link previews: generic title, no description or image.
export const metadata: Metadata = {
  title: { absolute: 'Хайрт' },
  description: null,
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
  referrer: 'no-referrer',
  openGraph: null,
  twitter: null
};

/** Checked per request: the page is dynamic, so this is the time the letter is opened. */
function isFuture(iso: string) { return new Date(iso).getTime() > Date.now(); }

export default async function RecipientPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const L = await letterByToken(token);
  // Same answer for "never existed", "revoked" and "not paid": never reveal which.
  if (!L) {
    return (
      <GateShell flower="rose" table="oak" light="day">
        <h1>Хайрт</h1>
        <p>{letterText.mn.invalid}</p>
        <p lang="en">{letterText.en.invalid}</p>
      </GateShell>
    );
  }
  const c = L.draft.content;
  const T = letterText[c.lang] ?? letterText.mn;
  const f = L.tpl.features;

  // 1. Opening date: only the countdown is sent, no content.
  if (f.countdown && L.draft.unlock_at && isFuture(L.draft.unlock_at)) {
    return <GateShell flower={c.flower} table={c.table} light={c.light} lang={c.lang}><Countdown at={L.draft.unlock_at} lang={c.lang} /></GateShell>;
  }
  // 2. Password: only after a valid signed cookie for this link.
  if (f.password && L.draft.password_hash) {
    const jar = await cookies();
    if (!grantValid(L.tokenHash, L.draft.password_hash, jar.get(grantCookieName(L.tokenHash))?.value)) {
      return <GateShell flower={c.flower} table={c.table} light={c.light} lang={c.lang}><h1>{T.locked}</h1><PasswordGate token={token} lang={c.lang} /></GateShell>;
    }
  }
  // 3. The letter. Record the first opening for the sender.
  if (!L.order.opened_at) await db().from('orders').update({ opened_at: new Date().toISOString() }).eq('id', L.order.id).is('opened_at', null);
  const { count } = await db().from('replies').select('id', { count: 'exact', head: true }).eq('order_id', L.order.id);
  const view = await buildView(L.draft, L.tpl, (count ?? 0) > 0);
  return <RecipientLetter view={view} token={token} storageKey={L.tokenHash.slice(0, 12)} />;
}
