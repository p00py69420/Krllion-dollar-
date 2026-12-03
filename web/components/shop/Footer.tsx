import type { Lang } from '@/lib/types';
import { t } from '@/lib/i18n';

export function Footer({ lang }: { lang: Lang }) {
  return (
    <footer className="mt-16 border-t border-hairline bg-surface-soft">
      <div className="mx-auto max-w-[1280px] px-6 py-12 text-caption text-muted">
        <p>{t(lang).footer}</p>
        <p className="mt-2">© {new Date().getFullYear()} Хайрт</p>
      </div>
    </footer>
  );
}
