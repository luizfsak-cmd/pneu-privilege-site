import Image from 'next/image';
import logoSm from '@/assets/logo-sm.webp';
import { getNavigation, getUi } from '@/lib/content';
import type { Locale } from '@/types';
import { LocalizedLink } from '../ui/LocalizedLink';
import { HeaderNav } from './HeaderNav';
import styles from './SiteHeader.module.css';

export function SiteHeader({ locale }: { locale: Locale }) {
  const ui = getUi(locale);
  const nav = getNavigation();
  const items = [...nav.main, ...nav.extra].map((i) => ({ href: i.href, label: i.label[locale], main: nav.main.includes(i) }));
  return (
    <header className={styles.header}>
      <div className={`container ${styles.bar}`}>
        <LocalizedLink locale={locale} href="/" className={styles.brand} aria-label={ui('homeLink')}>
          <Image src={logoSm} alt="" width={44} height={44} priority />
          <span>Pneu Privilège</span>
        </LocalizedLink>
        <HeaderNav
          locale={locale}
          items={items}
          cta={{ href: nav.cta.href, label: nav.cta.label[locale] }}
          labels={{ main: ui('mainNav'), mobile: ui('mobileNav'), open: ui('menuOpen'), close: ui('menuClose'), menu: ui('menu'), lang: ui('langGroup'), fr: ui('langFr'), en: ui('langEn') }}
        />
      </div>
    </header>
  );
}
