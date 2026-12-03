import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { grantCookieName, grantValid, hashToken, looksLikeToken } from '@/lib/token';
import { buildLetterView } from '@/lib/letters';
import { letterText } from '@/lib/i18n';
import type { LetterRow, Template } from '@/lib/types';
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

type LetterWithTemplate = LetterRow & { templates: Template };

export default async function RecipientPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const invalid = <GateShell light="morning" slug="note"><h1>Хайрт</h1><p>{letterText.mn.invalid}</p><p lang="en">{letterText.en.invalid}</p></GateShell>;
  if (!looksLikeToken(token)) return invalid;

  const db = supabaseAdmin();
  const tokenHash = hashToken(token);
  const { data } = await db.from('letters').select('*, templates(*)').eq('token_hash', tokenHash).eq('status', 'paid').maybeSingle();
  // Same answer for "never existed", "revoked" and "not paid": never reveal which.
  if (!data) return invalid;
  const letter = data as LetterWithTemplate;
  const template = letter.templates;
  const T = letterText[letter.lang] ?? letterText.mn;

  // 1. Opening date: only the countdown is sent, no content.
  if (template.features.countdown && letter.unlock_at && new Date(letter.unlock_at).getTime() > Date.now()) {
    return (
      <GateShell light={letter.light} slug={template.slug} lang={letter.lang} flower={letter.flower}>
        <Countdown at={letter.unlock_at} lang={letter.lang} />
      </GateShell>
    );
  }

  // 2. Password: only after a valid signed cookie for this link.
  if (template.features.password && letter.password_hash) {
    const jar = await cookies();
    if (!grantValid(tokenHash, jar.get(grantCookieName(tokenHash))?.value)) {
      return (
        <GateShell light={letter.light} slug={template.slug} lang={letter.lang} flower={letter.flower}>
          <h1>{T.locked}</h1>
          <PasswordGate token={token} lang={letter.lang} />
        </GateShell>
      );
    }
  }

  // 3. The letter. Record the first opening for the sender.
  if (!letter.opened_at) await db.from('letters').update({ opened_at: new Date().toISOString() }).eq('id', letter.id).is('opened_at', null);
  const view = await buildLetterView(db, letter, template);
  return <RecipientLetter view={view} token={token} storageKey={tokenHash.slice(0, 12)} />;
}
