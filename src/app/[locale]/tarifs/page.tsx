import type { Metadata } from 'next';
import { Discounts } from '@/components/pricing/Discounts';
import { PricingTable } from '@/components/pricing/PricingTable';
import { TravelSection } from '@/components/pricing/TravelSection';
import { LocalizedLink } from '@/components/ui/LocalizedLink';
import { PageHeader } from '@/components/ui/PageHeader';
import { Reveal } from '@/components/ui/Reveal';
import { getNavigation, getPricing, getUi } from '@/lib/content';
import { JsonLd } from '@/components/seo/JsonLd';
import { servicesGraph } from '@/lib/seo/jsonld';
import { pageMetadata } from '@/lib/seo/metadata';
import type { Locale } from '@/types';

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  return pageMetadata((await params).locale, 'tarifs');
}

export default async function TarifsPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const ui = getUi(locale);
  return (
    <>
      <JsonLd data={servicesGraph(locale)} />
      <PageHeader locale={locale} title={ui('prices.title')} lead={getPricing().intro[locale]} crumb={ui('title.tarifs')} />
      <section className="section" aria-label={ui('prices.title')}>
        <div className="container"><PricingTable locale={locale} /></div>
      </section>
      <section className="section" id="deplacement" aria-labelledby="trav-h">
        <Reveal className="container">
          <h2 id="trav-h" className="rib">{ui('travel.title')}</h2>
          <TravelSection locale={locale} />
        </Reveal>
      </section>
      <section className="section" id="rabais" aria-labelledby="disc-h">
        <Reveal className="container">
          <h2 id="disc-h" className="rib">{ui('disc.title')}</h2>
          <Discounts locale={locale} />
          <p style={{ marginTop: '1.5rem' }}>
            <LocalizedLink locale={locale} href="/calculateur" className="btn fill">{getNavigation().cta.label[locale]}</LocalizedLink>
          </p>
        </Reveal>
      </section>
    </>
  );
}
