import type { Metadata } from 'next';
import { Calculator } from '@/components/calculator/Calculator';
import { PageHeader } from '@/components/ui/PageHeader';
import { calculatorStrings, coupons, getUi, site, uiKeys } from '@/lib/content';
import { pageMetadata } from '@/lib/seo/metadata';
import { PROMO_API_URL } from '@/lib/promo/config';
import type { Locale } from '@/types';

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  return pageMetadata((await params).locale, 'calculateur');
}

export default async function CalculateurPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const ui = getUi(locale);
  const labels = Object.fromEntries(uiKeys().filter((k) => k.startsWith('calc.')).map((k) => [k, ui(k)]));
  return (
    <>
      <PageHeader locale={locale} title={ui('calc.title')} lead={ui('calc.sub')} crumb={ui('title.calculateur')} />
      <section className="section" aria-label={ui('calc.title')}>
        <div className="container">
          <Calculator locale={locale} strings={calculatorStrings[locale]} ui={labels} contact={{ whatsapp: site.whatsapp, email: site.email }} coupons={coupons} demo={site.demoMode} promoApiUrl={PROMO_API_URL} />
        </div>
      </section>
    </>
  );
}
