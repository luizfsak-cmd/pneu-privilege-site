import { getPromos, getUi } from '@/lib/content';
import type { Locale } from '@/types';
import { LocalizedLink } from '../ui/LocalizedLink';
import { RichText } from '../ui/RichText';
import styles from './PromoBar.module.css';

export function PromoBar({ locale }: { locale: Locale }) {
  const ui = getUi(locale);
  return (
    <aside className={styles.bar} aria-label={ui('promos')}>
      <div className={`container ${styles.in}`}>
        {getPromos().items.map((p) => (
          <LocalizedLink key={p.href} locale={locale} href={p.href}><RichText html={p.text[locale]} /></LocalizedLink>
        ))}
      </div>
    </aside>
  );
}
