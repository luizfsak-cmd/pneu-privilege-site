import { notFound } from 'next/navigation';
import { DemoGuard } from '@/components/layout/DemoGuard';
import { PromoBar } from '@/components/layout/PromoBar';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { TestBar } from '@/components/layout/TestBar';
import { Toast } from '@/components/ui/Toast';
import { getUi, site } from '@/lib/content';
import { LocaleProvider } from '@/lib/i18n/context';
import { LOCALES, isLocale } from '@/types';
import { barlow, barlowCondensed } from '../fonts';
import '@/styles/globals.css';

export const dynamicParams = false;
export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

export default async function LocaleLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const ui = getUi(locale);
  return (
    <html lang={locale} className={`${barlow.variable} ${barlowCondensed.variable}`}>
      <body>
        <a className="skip" href="#main">{ui('skip')}</a>
        <TestBar locale={locale} />
        <PromoBar locale={locale} />
        <SiteHeader locale={locale} />
        <LocaleProvider value={locale}>
          <main id="main" tabIndex={-1}>{children}</main>
        </LocaleProvider>
        <SiteFooter locale={locale} />
        <Toast />
        {site.demoMode && <DemoGuard message={ui('toastDemo')} />}
      </body>
    </html>
  );
}
