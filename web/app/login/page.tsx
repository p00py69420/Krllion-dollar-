import { Header } from '@/components/shop/Header';
import { OtpLogin } from '@/components/shop/OtpLogin';
import { getLang } from '@/lib/lang';
import { t } from '@/lib/i18n';

export const metadata = { title: 'Нэвтрэх / Sign in', robots: { index: false } };

export default async function Login({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const lang = await getLang();
  const d = t(lang);
  const raw = (await searchParams).next || '/letters';
  const next = raw.startsWith('/') && !raw.startsWith('//') ? raw : '/letters';
  return (
    <>
      <Header />
      <main className="mx-auto max-w-[420px] px-6 py-12">
        <h1 className="text-display-xl font-bold">{d.loginTitle}</h1>
        <p className="mt-1 mb-8 text-body text-muted">{d.loginSub}</p>
        <OtpLogin lang={lang} next={next} />
      </main>
    </>
  );
}
