import Image from 'next/image';
import logo from '@/assets/logo.webp';
import hero1280 from '@/assets/hero-1280.webp';
import hero800 from '@/assets/hero-800.webp';
import hero480 from '@/assets/hero-480.webp';
import heroMobile from '@/assets/hero-m.webp';
import { getContact, getHero, getPromos, getUi } from '@/lib/content';
import { HeroVideo } from './HeroVideo';
import { RichText } from '../ui/RichText';
import { money } from '@/lib/calculator/format';
import type { Locale } from '@/types';
import { LocalizedLink } from '../ui/LocalizedLink';
import styles from './Hero.module.css';

/**
 * Hero plein écran avec photo de fond (camion Pneu Privilège, service à domicile) et voile sombre.
 * Vidéo de fond (HeroVideo, MP4 léger) par-dessus l'image; l'image reste le fallback.
 * Image: quatre fichiers WebP (480/800/1280 + recadrage mobile) servis via <picture>; chargement prioritaire (LCP).
 * Boutons: « Calculer mon prix » → /calculateur ; « Prendre rendez-vous » → formulaire de demande (#request) de la calculatrice.
 * Les règles de prix et la logique de demande ne sont pas touchées ici.
 */
export function Hero({ locale }: { locale: Locale }) {
  const hero = getHero();
  const ui = getUi(locale);
  const promo = getPromos().items[0]!;
  const contact = getContact();
  const sp = hero.startingPrices;
  const lines = hero.title[locale].split(/(?<=\.)\s+/);
  return (
    <section className={styles.hero} aria-labelledby="hero-title">
      <picture className={styles.media}>
        <source media="(max-width: 640px)" srcSet={`${heroMobile.src} ${heroMobile.width}w`} sizes="100vw" type="image/webp" />
        <source srcSet={`${hero480.src} 480w, ${hero800.src} 800w, ${hero1280.src} 1280w`} sizes="100vw" type="image/webp" />
        <img src={hero1280.src} width={hero1280.width} height={hero1280.height} alt="" fetchPriority="high" decoding="async" className={styles.img} />
      </picture>
      <HeroVideo pauseLabel={ui('hero.video.pause')} playLabel={ui('hero.video.play')} />
      <div className={styles.shade} aria-hidden="true" />

      <div className={`container ${styles.inner}`}>
        <div className={styles.text}>
          <Image src={logo} alt="Pneu Privilège" width={88} height={88} priority className={styles.logo} />
          <p className={styles.eyebrow}>{hero.eyebrow[locale]}</p>
          <h1 id="hero-title" className={styles.title}>
            {lines.map((l, i) => <span key={i} className={i === lines.length - 1 ? styles.last : undefined}>{l}</span>)}
          </h1>
          <p className={styles.sub}>{hero.lead[locale]}</p>
          <div className={styles.cta}>
            <LocalizedLink locale={locale} href="/calculateur" className={`btn ${styles.primary}`}>{hero.primaryCta[locale]}</LocalizedLink>
            <LocalizedLink locale={locale} href="/calculateur#request" className={`btn ${styles.secondary}`}>{hero.secondaryCta[locale]}</LocalizedLink>
          </div>
          <ul className={styles.facts}>
            {hero.facts.map((f) => <li key={f.fr}>{f[locale]}</li>)}
          </ul>
        </div>
      </div>

      <div className={`container ${styles.stripWrap}`}>
        <aside className={styles.strip} aria-labelledby="hero-card-title">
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
