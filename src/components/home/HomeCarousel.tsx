import { BASE_PATH } from '@/lib/seo/metadata';
import { getCarousel, getDiscounts, getServices, getUi } from '@/lib/content';
import type { Locale } from '@/types';
import { LocalizedLink } from '../ui/LocalizedLink';
import { Reveal } from '../ui/Reveal';
import { ServiceCarousel, type Slide } from './ServiceCarousel';
import styles from './Sections.module.css';

export function HomeCarousel({ locale }: { locale: Locale }) {
  const ui = getUi(locale);
  const services = getServices().items;
  const discounts = getDiscounts().items;
  const img = (name: string, altKey: string) => ({ src: `${BASE_PATH}/img/services/service-${name}.webp`, alt: ui(altKey) });
  const slides: Slide[] = getCarousel().items.map((it, i) => {
    if (it.kind === 'service') {
      const s = services[it.ref]!;
      return { id: `s${i}`, image: it.image && it.imageAlt ? img(it.image, it.imageAlt) : undefined, title: s.title[locale], price: s.price[locale], body: s.body[locale], detailsHref: `/services#${it.anchor}`, calcHref: `/calculateur?service=${it.service}` };
    }
    if (it.kind === 'extra') {
      return { id: `e${i}`, image: img(it.image, it.imageAlt), title: ui(`car.${it.extra}.title`), price: ui(`car.${it.extra}.price`), body: ui(`car.${it.extra}.body`), detailsHref: it.link, detailsLabel: ui(it.extra === 'tpms' ? 'car.tpms.cta' : 'car.contact') };
    }
    // Plan annuel / flotte: sem arte oficial fornecida ainda; nenhuma imagem genérica é usada.
    const d = discounts[it.ref]!;
    const plain = d.body[locale].replace(/<[^>]+>/g, '');
    return { id: `o${i}`, title: d.title[locale], price: d.badge, body: plain, detailsHref: it.link, calcHref: it.service ? `/calculateur?service=${it.service}` : undefined };
  });
  return (
    <section className="section" aria-labelledby="car-h">
      <Reveal className="container">
        <h2 id="car-h" className="rib">{ui('home.services')}</h2>
        <ServiceCarousel
          locale={locale}
          slides={slides}
          labels={{ region: ui('car.label'), prev: ui('car.prev'), next: ui('car.next'), dots: ui('car.dots'), details: ui('car.details'), calc: ui('car.calc'), goto: ui('car.goto'), slide: ui('car.slide'), zoom: ui('car.zoom'), zoomClose: ui('car.zoomClose') }}
        />
        <p className={styles.more}><LocalizedLink locale={locale} href="/services">{ui('home.allServices')}</LocalizedLink></p>
      </Reveal>
    </section>
  );
}
