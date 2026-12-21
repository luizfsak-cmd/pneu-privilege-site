import { getPricing, getUi } from '@/lib/content';
import { money } from '@/lib/calculator/format';
import type { Locale } from '@/types';
import { RichText } from '../ui/RichText';
import styles from './PricingTable.module.css';

type Cell = { cents: number; plus: boolean } | { text: { fr: string; en: string } };

function cellText(c: Cell, locale: Locale) {
  if ('text' in c) return c.text[locale];
  const m = money(c.cents, locale).replace(',00', '').replace('.00', '');
  return (c.plus ? '+ ' : '') + m;
}

/** Tableau des tarifs: tableau en bureau, blocs lisibles (avec en-têtes de catégorie) en mobile. */
export function PricingTable({ locale }: { locale: Locale }) {
  const ui = getUi(locale);
  const p = getPricing();
  const cats = [ui('prices.colCar'), ui('prices.colSuv'), ui('prices.colTruck')];
  return (
    <div>
      <table className={styles.table}>
        <caption className="sr-only">{ui('prices.title')}</caption>
        <thead>
          <tr><th scope="col"><span className="sr-only">{ui('prices.title')}</span></th>{cats.map((c) => <th key={c} scope="col">{c}</th>)}</tr>
        </thead>
        {p.groups.map((g) => (
          <tbody key={g.title.fr}>
            <tr className={styles.group}><th colSpan={4} scope="colgroup">{g.title[locale]}</th></tr>
            {g.rows.map((r) => (
              <tr key={r.label.fr}>
                <th scope="row">{r.label[locale]}</th>
                {r.kind === 'byCategory'
                  ? r.values.map((v, i) => <td key={i} data-label={cats[i]} className={'text' in v || v.plus ? styles.sm : undefined}>{cellText(v, locale)}</td>)
                  : <td colSpan={3} className={'text' in r.value ? styles.sm : undefined}>{cellText(r.value, locale)}</td>}
              </tr>
            ))}
          </tbody>
        ))}
      </table>
      <ul className={styles.fine}>
        {p.notes.map((n) => <li key={n.fr}>{n[locale]}</li>)}
      </ul>
      <div className="notice">
        <p className="ntitle">{p.notice.title[locale]}</p>
        <p><RichText html={p.notice.body[locale]} /></p>
      </div>
    </div>
  );
}
