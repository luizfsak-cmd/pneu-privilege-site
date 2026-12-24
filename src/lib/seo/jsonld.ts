import commercial from '@/content/data/commercial.json';
import { getContact, getFaq, getPricing, getUi, site } from '@/lib/content';
import { localizedPath } from '@/lib/i18n/paths';
import type { Locale } from '@/types';
import { LOCALE_META } from '@/types';
import { absoluteUrl } from './metadata';

/**
 * Dados estruturados (Schema.org, JSON-LD). Tudo vem do conteúdo oficial do site (preços, horários, FAQ), para manter a consistência.
 * Regras: nenhum endereço postal (empresa de atendimento em domicílio), nenhuma avaliação/nota, e telefone/e-mail só entram quando
 * o site deixa o modo demonstração (os contatos atuais são fictícios).
 */
const ORG_ID = () => absoluteUrl('/#organization');
const WEB_ID = () => absoluteUrl('/#website');
const cad = (cents: number) => Number((cents / 100).toFixed(2));
const clean = (s: string) => s.replace(/\s*\*+$/, '').trim();

export function businessNode(locale: Locale) {
  const ui = getUi(locale);
  const contact = getContact();
  const live = !site.demoMode && !site.testMode;
  const { origin, maxKm } = commercial.travel;
  return {
    '@type': ['AutoRepair', 'Organization'],
    '@id': ORG_ID(),
    name: site.name,
    url: absoluteUrl(localizedPath(locale, '/')),
    description: ui('seo.desc.home'),
    slogan: contact.footerTagline[locale],
    logo: absoluteUrl('/icon.webp'),
    image: absoluteUrl('/og-image.png'),
    knowsLanguages: ['fr-CA', 'en-CA', 'pt-BR', 'es'],
    currenciesAccepted: 'CAD',
    priceRange: `${cad(commercial.prices.plug)}–${cad(commercial.prices.mount.truck)} CAD`,
    ...(live ? { telephone: site.phone.e164, email: site.email } : {}),
    // Atendimento em domicílio: sem endereço postal; área = raio de atendimento ao redor de Montréal.
    areaServed: [
      { '@type': 'City', name: 'Montréal', containedInPlace: { '@type': 'AdministrativeArea', name: 'Québec' } },
      { '@type': 'GeoCircle', geoMidpoint: { '@type': 'GeoCoordinates', latitude: origin.lat, longitude: origin.lon }, geoRadius: maxKm * 1000 },
    ],
    openingHoursSpecification: [{
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
      opens: `${String(commercial.hours.openHour).padStart(2, '0')}:00`,
      closes: `${commercial.hours.closeHour}:00`,
    }],
    hasOfferCatalog: { '@id': absoluteUrl(`${localizedPath(locale, '/tarifs')}#catalog`) },
  };
}

export function websiteNode(locale: Locale) {
  return { '@type': 'WebSite', '@id': WEB_ID(), url: absoluteUrl(localizedPath(locale, '/')), name: site.name, inLanguage: LOCALE_META[locale].hreflang, publisher: { '@id': ORG_ID() } };
}

/** Um `Service` por grupo da tabela de preços, com `Offer`/`AggregateOffer` em CAD (os mesmos valores do site e do calculador). */
export function serviceNodes(locale: Locale) {
  const pricing = getPricing();
  return pricing.groups.map((g) => {
    const offers = g.rows.flatMap((r): object[] => {
      const name = clean(r.label[locale]);
      if (r.kind === 'byCategory') {
        const vals = r.values.flatMap((v) => ('cents' in v ? [v] : []));
        if (!vals.length || vals.some((v) => v.plus)) return [];   // suppléments (« + 25 $ »): pas des prix de départ autonomes
        const cents = vals.map((v) => v.cents);
        return [{ '@type': 'AggregateOffer', name, priceCurrency: 'CAD', lowPrice: cad(Math.min(...cents)), highPrice: cad(Math.max(...cents)), offerCount: cents.length }];
      }
      if ('cents' in r.value) return [{ '@type': 'Offer', name, priceCurrency: 'CAD', price: cad(r.value.cents) }];
      return [];   // « prix sur demande »: aucun prix inventé
    });
    return {
      '@type': 'Service', name: g.title[locale], provider: { '@id': ORG_ID() }, serviceType: g.title[locale],
      areaServed: { '@type': 'City', name: 'Montréal' }, offers,
    };
  });
}

export function offerCatalogNode(locale: Locale) {
  const nodes = serviceNodes(locale);
  return { '@type': 'OfferCatalog', '@id': absoluteUrl(`${localizedPath(locale, '/tarifs')}#catalog`), name: getUi(locale)('title.tarifs'), itemListElement: nodes.map((s) => ({ '@type': 'OfferCatalog', name: s.name, itemListElement: s.offers })) };
}

export function faqNode(locale: Locale) {
  return { '@type': 'FAQPage', inLanguage: LOCALE_META[locale].hreflang, mainEntity: getFaq().groups.flatMap((g) => g.items.map((i) => ({ '@type': 'Question', name: i.q[locale], acceptedAnswer: { '@type': 'Answer', text: i.a[locale] } }))) };
}

export const graph = (nodes: object[]) => ({ '@context': 'https://schema.org', '@graph': nodes });
/** Serialização segura para <script>: impede fechar a tag. */
export const toJson = (data: object) => JSON.stringify(data).replace(/</g, '\\u003c');

export function siteGraph(locale: Locale) { return graph([businessNode(locale), websiteNode(locale)]); }
export function servicesGraph(locale: Locale) { return graph([...serviceNodes(locale), offerCatalogNode(locale)]); }
export function faqGraph(locale: Locale) { return graph([faqNode(locale)]); }
