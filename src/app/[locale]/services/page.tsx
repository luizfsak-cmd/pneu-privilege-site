import type { Metadata } from 'next';
import { GarageSimulator } from '@/components/services/GarageSimulator';
import { ServiceList } from '@/components/services/ServiceList';
import { PageHeader } from '@/components/ui/PageHeader';
import { Reveal } from '@/components/ui/Reveal';
import { commercial, getAdvantages, getServices, getUi } from '@/lib/content';
import { JsonLd } from '@/components/seo/JsonLd';
import { servicesGraph } from '@/lib/seo/jsonld';
import { pageMetadata } from '@/lib/seo/metadata';
import type { Locale } from '@/types';

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  return pageMetadata((await params).locale, 'services');
}

export default async function ServicesPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const ui = getUi(locale);
  return (
    <>
      <JsonLd data={servicesGraph(locale)} />
      <PageHeader locale={locale} title={ui('services.title')} lead={getServices().intro[locale]} crumb={ui('title.services')} />
      <section className="section" aria-label={ui('services.title')}>
        <div className="container"><ServiceList locale={locale} /></div>
      </section>
      <section className="section" aria-labelledby="why-h">
        <Reveal className="container">
          <h2 id="why-h" className="rib">{ui('home.why')}</h2>
          <p className="sub">{ui('home.whyLead')}</p>
          <ul style={{ listStyle: 'none', display: 'grid', gap: '1.5rem', marginBottom: '2rem' }}>
            {getAdvantages().items.map((a) => (
              <li key={a.title.fr} style={{ borderTop: '2px solid var(--ice-line)', paddingTop: '0.9rem' }}>
                <h3 style={{ color: 'var(--ice)' }}>{a.title[locale]}</h3>
                <p style={{ margin: 0, color: 'var(--muted)' }}>{a.body[locale]}</p>
              </li>
            ))}
          </ul>
          <div id="simulateur" style={{ scrollMarginTop: 'calc(var(--header-h) + 16px)' }}>
            <GarageSimulator locale={locale} fuelCentsPerKm={commercial.garageSimulator.fuelCentsPerKm}
              labels={{ title: ui('sim.title'), km: ui('sim.km'), min: ui('sim.min'), hour: ui('sim.hour'), fuel: ui('sim.fuel'), time: ui('sim.time'), total: ui('sim.total'), note: ui('sim.note') }} />
          </div>
        </Reveal>
      </section>
    </>
  );
}
