import { notFound } from 'next/navigation';
import { DemoGuard } from '@/components/layout/DemoGuard';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { TestBar } from '@/components/layout/TestBar';
import { PromoModal } from '@/components/promo/PromoModal';
import { JsonLd } from '@/components/seo/JsonLd';
import { siteGraph } from '@/lib/seo/jsonld';
import { Analytics } from '@/components/analytics/Analytics';
import { analyticsEnabled, GA_ID, GA_LINKER_DOMAINS, SITE_MODE } from '@/lib/analytics/config';
import { localizedPath } from '@/lib/i18n/paths';
import { Toast } from '@/components/ui/Toast';
import { getUi, site, uiKeys } from '@/lib/content';
import { LocaleProvider } from '@/lib/i18n/context';
import { LOCALES, LOCALE_META, isLocale } from '@/types';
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
  const promoLabels = Object.fromEntries(uiKeys().filter((k) => k.startsWith('promo.')).map((k) => [k, ui(k)]));
  const consentLabels = Object.fromEntries(uiKeys().filter((k) => k.startsWith('consent.')).map((k) => [k, ui(k)]));
  return (
    <html lang={LOCALE_META[locale].htmlLang} className={`${barlow.variable} ${barlowCondensed.variable}`}>
      <body>
        <JsonLd data={siteGraph(locale)} />
        <a className="skip" href="#main">{ui('skip')}</a>
        <TestBar locale={locale} />
        <SiteHeader locale={locale} />
        <LocaleProvider value={locale}>
          <main id="main" tabIndex={-1}>{children}</main>
        </LocaleProvider>
        <SiteFooter locale={locale} />
        <Toast />
        {analyticsEnabled && <Analytics id={GA_ID} locale={locale} privacyHref={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}${localizedPath(locale, '/confidentialite')}`} ui={consentLabels} siteMode={SITE_MODE} linkerDomains={GA_LINKER_DOMAINS} />}
        <PromoModal locale={locale} ui={promoLabels} />
        {site.demoMode && <DemoGuard message={ui('toastDemo')} />}
      </body>
    </html>
  );
}
