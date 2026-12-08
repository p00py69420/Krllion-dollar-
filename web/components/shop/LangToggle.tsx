'use client';
import { useRouter } from 'next/navigation';
import type { Lang } from '@/lib/types';

function setLangCookie(l: Lang) {
  document.cookie = `lang=${l}; path=/; max-age=31536000; samesite=lax`;
}

export function LangToggle({ lang }: { lang: Lang }) {
  const router = useRouter();
  const set = (l: Lang) => {
    setLangCookie(l);
    router.refresh();
  };
  return (
    <div className="flex rounded-pill border border-hairline p-1" role="group" aria-label="Language / Хэл">
      {(['mn', 'en'] as Lang[]).map(l => (
        <button key={l} type="button" onClick={() => set(l)} aria-pressed={lang === l}
          className={`h-9 min-w-11 px-3 rounded-pill text-small font-semibold ${lang === l ? 'bg-ink text-canvas' : 'text-ink'}`}>
          {l === 'mn' ? 'МН' : 'EN'}
        </button>
      ))}
    </div>
  );
}
