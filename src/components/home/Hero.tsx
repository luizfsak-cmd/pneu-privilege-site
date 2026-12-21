import Image from 'next/image';
import logo from '@/assets/logo.webp';
import { getContact, getHero, getPromos } from '@/lib/content';
import { RichText } from '../ui/RichText';
import { money } from '@/lib/calculator/format';
import type { Locale } from '@/types';
import { LocalizedLink } from '../ui/LocalizedLink';
import styles from './Hero.module.css';

/**
 * Hero en deux colonnes. Emplacement photo: remplacer la carte de droite par une vraie photo autorisée du service
 * (WebP, width/height déclarés, priority, sans lazy loading). Aucune photo de banque d'images n'est utilisée.
 */
export function Hero({ locale }: { locale: Locale }) {
  const hero = getHero();
  const promo = getPromos().items[0]!;
  const contact = getContact();
  const sp = hero.startingPrices;
  return (
    <section className={styles.hero} aria-labelledby="hero-title">
      <div className={`container ${styles.grid}`}>
        <div className={styles.text}>
          <p className={styles.eyebrow}>{hero.eyebrow[locale]}</p>
          <h1 id="hero-title">{hero.title[locale]}</h1>
          <p className="lead">{hero.lead[locale]}</p>
          <div className={styles.cta}>
            <LocalizedLink locale={locale} href="/calculateur" className="btn fill">{hero.primaryCta[locale]}</LocalizedLink>
            <LocalizedLink locale={locale} href="/services" className="btn line">{hero.secondaryCta[locale]}</LocalizedLink>
          </div>
          <ul className={styles.facts}>
            {hero.facts.map((f) => <li key={f.fr}>{f[locale]}</li>)}
          </ul>
        </div>
        <aside className={styles.card} aria-labelledby="hero-card-title">
          <Image src={logo} alt="Pneu Privilège" width={132} height={132} priority className={styles.logo} />
          <h2 id="hero-card-title">{sp.title[locale]}</h2>
          <ul className={styles.prices}>
            {sp.items.map((i) => (
              <li key={i.label.fr}><span>{i.label[locale]}</span><b>{money(i.cents, locale).replace(',00', '').replace('.00', '')}</b></li>
            ))}
          </ul>
          <p className={styles.note}>{sp.note[locale]}</p>
          <p className={styles.zone}>{contact.zoneHours[locale]}</p>
          <LocalizedLink locale={locale} href="/tarifs#nouveau-client" className={styles.promo}>
            <RichText html={promo.text[locale]} />
          </LocalizedLink>
        </aside>
      </div>
    </section>
  );
}
