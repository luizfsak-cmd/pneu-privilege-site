import { getNavigation, getAdvantages, getClub, getDiscounts, getFaq, getHowItWorks, getUi } from '@/lib/content';
import type { Locale } from '@/types';
import { Accordion } from '../ui/Accordion';
import { LocalizedLink } from '../ui/LocalizedLink';
import { Reveal } from '../ui/Reveal';
import { RichText } from '../ui/RichText';
import styles from './Sections.module.css';

export function HowItWorks({ locale }: { locale: Locale }) {
  const ui = getUi(locale);
  return (
    <section className="section" aria-labelledby="how-h">
      <Reveal className="container">
        <h2 id="how-h" className="rib">{ui('home.how')}</h2>
        <ol className={styles.steps}>
          {getHowItWorks().steps.map((s, i) => (
            <li key={i}><span className={styles.num} aria-hidden="true">{i + 1}</span><p><RichText html={s[locale]} /></p></li>
          ))}
        </ol>
      </Reveal>
    </section>
  );
}

export function Benefits({ locale }: { locale: Locale }) {
  const ui = getUi(locale);
  return (
    <section className="section" aria-labelledby="why-h">
      <Reveal className="container">
        <h2 id="why-h" className="rib">{ui('home.why')}</h2>
        <p className="sub">{ui('home.whyLead')}</p>
        <ul className={styles.benefits}>
          {getAdvantages().items.map((a) => (
            <li key={a.title.fr}><h3>{a.title[locale]}</h3><p>{a.body[locale]}</p></li>
          ))}
        </ul>
        <LocalizedLink locale={locale} href="/services#simulateur">{ui('home.whyMore')}</LocalizedLink>
      </Reveal>
    </section>
  );
}

export function CalcTeaser({ locale }: { locale: Locale }) {
  const ui = getUi(locale);
  return (
    <section className={styles.teaser} aria-labelledby="teaser-h">
      <Reveal className={`container ${styles.teaserIn}`}>
        <div>
          <h2 id="teaser-h">{ui('home.calcTitle')}</h2>
          <p>{ui('home.calcLead')}</p>
        </div>
        <LocalizedLink locale={locale} href="/calculateur" className="btn fill">{getNavigation().cta.label[locale]}</LocalizedLink>
      </Reveal>
    </section>
  );
}

export function PromoTiles({ locale }: { locale: Locale }) {
  const ui = getUi(locale);
  const items = getDiscounts().items.filter((d) => d.id === 'nouveau-client' || d.id === 'recommandation');
  return (
    <section className="section" aria-labelledby="promo-h">
      <Reveal className="container">
        <h2 id="promo-h" className="rib">{ui('home.promos')}</h2>
        <ul className={styles.promos}>
          {items.map((d) => (
            <li key={d.id}>
              <span className={styles.badge}>{d.badge}</span>
              <div><h3>{d.title[locale]}</h3><p><RichText html={d.body[locale]} /></p></div>
            </li>
          ))}
        </ul>
        <LocalizedLink locale={locale} href="/tarifs#rabais">{ui('home.promosAll')}</LocalizedLink>
      </Reveal>
    </section>
  );
}

export function ClubTeaser({ locale }: { locale: Locale }) {
  const ui = getUi(locale);
  const perks = getClub().perks;
  return (
    <section className="section" aria-labelledby="club-h">
      <Reveal className={`container ${styles.club}`}>
        <div>
          <h2 id="club-h" className="rib">{ui('home.clubTitle')}</h2>
          <p className="sub">{ui('home.clubLead')}</p>
          <LocalizedLink locale={locale} href="/club" className="btn line">{ui('home.clubCta')}</LocalizedLink>
        </div>
        <ul className={styles.perkList}>
          {perks.slice(0, 3).map((p) => <li key={p.title.fr}>{p.title[locale]}</li>)}
        </ul>
      </Reveal>
    </section>
  );
}

export function FaqPreview({ locale }: { locale: Locale }) {
  const ui = getUi(locale);
  const items = getFaq().groups[0]!.items.slice(0, 4).map((i) => ({ id: i.id, q: i.q[locale], a: i.a[locale] }));
  return (
    <section className="section" aria-labelledby="faqp-h">
      <Reveal className="container">
        <h2 id="faqp-h" className="rib">{ui('home.faq')}</h2>
        <Accordion items={items} />
        <p className={styles.more}><LocalizedLink locale={locale} href="/faq">{ui('home.faqAll')}</LocalizedLink></p>
      </Reveal>
    </section>
  );
}

export function FinalCta({ locale }: { locale: Locale }) {
  const ui = getUi(locale);
  return (
    <section className={styles.final} aria-labelledby="final-h">
      <Reveal className={`container ${styles.finalIn}`}>
        <h2 id="final-h">{ui('home.finalTitle')}</h2>
        <p>{ui('home.finalLead')}</p>
        <div className={styles.finalBtns}>
          <LocalizedLink locale={locale} href="/calculateur" className="btn fill">{getNavigation().cta.label[locale]}</LocalizedLink>
          <LocalizedLink locale={locale} href="/contact" className="btn line">Contact</LocalizedLink>
        </div>
      </Reveal>
    </section>
  );
}
