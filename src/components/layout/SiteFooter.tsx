import Image from 'next/image';
import logo from '@/assets/logo.webp';
import { getContact, getNavigation, getUi, site } from '@/lib/content';
import type { Locale } from '@/types';
import { ConsentLink } from '../analytics/ConsentLink';
import { analyticsEnabled } from '@/lib/analytics/config';
import { ContactLink } from '../ui/ContactLink';
import { LocalizedLink } from '../ui/LocalizedLink';
import { SocialLinks } from '../ui/SocialLinks';
import styles from './SiteFooter.module.css';

export function SiteFooter({ locale }: { locale: Locale }) {
  const ui = getUi(locale);
  const nav = getNavigation();
  const contact = getContact();
  const links = [{ href: '/', label: ui('home') }, ...nav.main.map((i) => ({ href: i.href, label: i.label[locale] })), ...nav.extra.map((i) => ({ href: i.href, label: i.label[locale] })), { href: nav.cta.href, label: nav.cta.label[locale] }];
  return (
    <footer className={styles.footer}>
      <div className={`container ${styles.grid}`}>
        <div className={styles.brand}>
          <Image src={logo} alt="" width={72} height={72} loading="lazy" />
          <p><b>Pneu Privilège</b><br />{contact.footerTagline[locale]}</p>
        </div>
        <nav aria-label={ui('footerNav')}>
          <ul className={styles.links}>
            {links.map((l) => (
              <li key={l.href}><LocalizedLink locale={locale} href={l.href}>{l.label}</LocalizedLink></li>
            ))}
          </ul>
        </nav>
        <div>
          <p className={styles.h}>Contact</p>
          <ul className={styles.contact}>
            <li><ContactLink kind="tel" ui={ui}>{site.phone.display}</ContactLink></li>
            <li><ContactLink kind="wa" ui={ui}>WhatsApp</ContactLink></li>
            <li><ContactLink kind="mail" ui={ui}>{site.email}</ContactLink></li>
          </ul>
          <SocialLinks urls={site.social} label={ui('social')} soonLabel={ui('soon')} soonMessage={ui('toastSoon')} />
        </div>
      </div>
      <div className={`container ${styles.note}`}>
        <p>{contact.footerNote[locale]}</p>
        <p><LocalizedLink locale={locale} href="/confidentialite">{ui('footer.privacy')}</LocalizedLink> · <LocalizedLink locale={locale} href="/conditions">{ui('footer.terms')}</LocalizedLink> · <LocalizedLink locale={locale} href="/espace">{ui('footer.space')}</LocalizedLink>{analyticsEnabled && <> · <ConsentLink label={ui('footer.consent')} /></>}</p>
      </div>
    </footer>
  );
}
