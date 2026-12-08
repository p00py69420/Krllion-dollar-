import Link from 'next/link';
import type { Lang } from '@/lib/types';
import { t } from '@/lib/i18n';
import { messengerUrl } from '@/lib/env';
import { Messenger } from './Messenger';

export function Footer({ lang, code }: { lang: Lang; code?: string | null }) {
  const d = t(lang);
  return (
    <footer className="mt-16 border-t border-hairline">
      <div className="mx-auto max-w-[1280px] px-6 py-12 pb-24 text-caption text-muted">
        <p>{d.footer}</p>
        <p className="mt-3 flex gap-5"><Link href="/find" className="underline underline-offset-4 hover:text-ink">{d.findOrder}</Link><Link href="/credits" className="underline underline-offset-4 hover:text-ink">Credits</Link></p>
        <p className="mt-2">© {new Date().getFullYear()} Хайрт</p>
      </div>
      <Messenger url={messengerUrl()} label={d.messenger} code={code} copyLabel={d.copy} copiedLabel={d.copied} />
    </footer>
  );
}
