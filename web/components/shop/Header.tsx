import Link from 'next/link';
import { getUser } from '@/lib/supabase/server';
import { getLang } from '@/lib/lang';
import { t } from '@/lib/i18n';
import { LangToggle } from './LangToggle';

export async function Header() {
  const [{ user }, lang] = await Promise.all([getUser(), getLang()]);
  const d = t(lang);
  return (
    <header className="sticky top-0 z-30 bg-canvas border-b border-hairline">
      <div className="mx-auto max-w-[1280px] h-20 px-6 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2 min-h-11" aria-label="Хайрт">
          <Mark />
          <span className="text-display-sm font-semibold tracking-[-0.18px]">Хайрт</span>
        </Link>
        <nav className="flex items-center gap-2">
          <LangToggle lang={lang} />
          {user ? (
            <Link href="/letters" className="btn-text px-3">{d.myLetters}</Link>
          ) : (
            <Link href="/login" className="btn-text px-3">{d.signIn}</Link>
          )}
        </nav>
      </div>
    </header>
  );
}

/** Our own mark: a folded letter with a heart-shaped seal. */
function Mark() {
  return (
    <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden="true">
      <rect x="3" y="7" width="26" height="19" rx="3" fill="none" stroke="#222" strokeWidth="2" />
      <path d="M4 9 L16 18 L28 9" fill="none" stroke="#222" strokeWidth="2" strokeLinejoin="round" />
      <path d="M16 25 C 12 22 10 20 10 17.5 C 10 15.6 11.5 14.5 13 14.5 C 14.4 14.5 15.4 15.4 16 16.4 C 16.6 15.4 17.6 14.5 19 14.5 C 20.5 14.5 22 15.6 22 17.5 C 22 20 20 22 16 25z" fill="#ff385c" />
    </svg>
  );
}
