import type { Metadata, Viewport } from 'next';
import { Manrope, Lora, Caveat, Cormorant_Garamond } from 'next/font/google';
import './globals.css';
import './letter.css';
import { getLang } from '@/lib/lang';
import { siteUrl } from '@/lib/token';

// Manrope for everything you tap or type, Cormorant for headings (shared with Түүх сайт); all four include cyrillic-ext (Ө ө Ү ү).
const manrope = Manrope({ subsets: ['latin', 'cyrillic', 'cyrillic-ext'], variable: '--font-manrope', display: 'swap' });
const lora = Lora({ subsets: ['latin', 'cyrillic', 'cyrillic-ext'], variable: '--font-lora', display: 'swap' });
const caveat = Caveat({ subsets: ['latin', 'cyrillic', 'cyrillic-ext'], weight: ['500', '700'], variable: '--font-caveat', display: 'swap' });
const cormorant = Cormorant_Garamond({ subsets: ['latin', 'cyrillic', 'cyrillic-ext'], weight: ['500', '600'], style: ['normal', 'italic'], variable: '--font-cormorant', display: 'swap' });

const description = 'QR кодоор нээгддэг хайрын захидал. Love letters that open with a QR code.';
export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: 'Хайрт', template: '%s · Хайрт' },
  description,
  applicationName: 'Хайрт',
  openGraph: { type: 'website', siteName: 'Хайрт', locale: 'mn_MN', alternateLocale: ['en_US'], title: 'Хайрт', description },
  twitter: { card: 'summary', title: 'Хайрт', description },
  formatDetection: { telephone: false, email: false, address: false }
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#16121c' };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = await getLang();
  return (
    <html lang={lang} className={`${manrope.variable} ${lora.variable} ${caveat.variable} ${cormorant.variable}`}>
      <body>{children}</body>
    </html>
  );
}
