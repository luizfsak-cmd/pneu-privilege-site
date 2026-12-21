import { getDiscounts } from '@/lib/content';
import type { Locale } from '@/types';
import { RichText } from '../ui/RichText';
import styles from './Discounts.module.css';

/** Rabais classés du plus grand au plus petit (ordre du contenu). */
export function Discounts({ locale }: { locale: Locale }) {
  return (
    <ul className={styles.deals}>
      {getDiscounts().items.map((d) => (
        <li key={d.title.fr + d.badge} id={d.id}>
          <span className={styles.n}>{d.badge}</span>
          <div><h3>{d.title[locale]}</h3><p><RichText html={d.body[locale]} /></p></div>
        </li>
      ))}
    </ul>
  );
}
