import { getContact, getHero, getPromos } from '@/lib/content';
import { money } from '@/lib/calculator/format';
import type { Locale } from '@/types';
import { LocalizedLink } from '../ui/LocalizedLink';
import { RichText } from '../ui/RichText';
import styles from './PriceStrip.module.css';

/** « Prix de départ »: section indépendante, juste sous la ligne dorée du Hero et avant « Nos services ». Contenu inchangé. */
export function PriceStrip({ locale }: { locale: Locale }) {
  const sp = getHero().startingPrices;
  const promo = getPromos().items[0]!;
  const contact = getContact();
  return (
    <section className={styles.wrap} aria-labelledby="hero-card-title">
      <div className="container">
        <aside className={styles.strip}>
          <h2 id="hero-card-title" className={styles.stripTitle}>{sp.title[locale]}</h2>
          <ul className={styles.prices}>
            {sp.items.map((i) => (
              <li key={i.label.fr}><span>{i.label[locale]}</span><b>{money(i.cents, locale).replace(',00', '').replace('.00', '')}</b></li>
            ))}
          </ul>
          <p className={styles.note}>{sp.note[locale]} <span className={styles.zone}>{contact.zoneHours[locale]}</span></p>
          <LocalizedLink locale={locale} href="/tarifs#nouveau-client" className={styles.promo}>
            <RichText html={promo.text[locale]} />
          </LocalizedLink>
        </aside>
      </div>
    </section>
  );
}
