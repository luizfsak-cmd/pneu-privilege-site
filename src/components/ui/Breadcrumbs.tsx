import { getUi } from '@/lib/content';
import type { Locale } from '@/types';
import { LocalizedLink } from './LocalizedLink';
import styles from './Breadcrumbs.module.css';

/** Fil d'Ariane des pages internes (pas sur l'accueil). */
export function Breadcrumbs({ locale, current }: { locale: Locale; current: string }) {
  const ui = getUi(locale);
  return (
    <nav aria-label={ui('breadcrumb')} className={styles.nav}>
      <ol>
        <li><LocalizedLink locale={locale} href="/">{ui('home')}</LocalizedLink></li>
        <li aria-current="page">{current}</li>
      </ol>
    </nav>
  );
}
