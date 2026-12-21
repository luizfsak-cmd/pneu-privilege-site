import { getPricing, getServices, getUi } from '@/lib/content';
import { money } from '@/lib/calculator/format';
import type { Locale } from '@/types';
import { LocalizedLink } from '../ui/LocalizedLink';
import styles from './ServiceList.module.css';

type Cell = { cents: number; plus: boolean } | { text: { fr: string; en: string } };
const cell = (c: Cell, l: Locale) => ('text' in c ? c.text[l] : (c.plus ? '+ ' : '') + money(c.cents, l).replace(',00', '').replace('.00', ''));

const SERVICES = [
  { anchor: 'changement-sur-roues', service: 'swap', groups: [{ g: 0, key: 'services.group.swap', rows: [0, 1, 2] }] },
  { anchor: 'montage-equilibrage', service: 'mount', groups: [{ g: 1, key: 'services.group.mount', rows: [0] }] },
  { anchor: 'reparation-tpms', service: 'repair', groups: [{ g: 2, key: 'services.repairLabel', rows: [0, 1] }, { g: 2, key: 'services.tpmsLabel', rows: [2, 3, 4, 5] }] },
] as const;

/** Les services réels, avec leurs tarifs de départ tirés du tableau officiel (aucun contenu inventé). */
export function ServiceList({ locale }: { locale: Locale }) {
  const ui = getUi(locale);
  const items = getServices().items;
  const pricing = getPricing();
  const cats = [ui('prices.colCar'), ui('prices.colSuv'), ui('prices.colTruck')];
  return (
    <div className={styles.list}>
      {SERVICES.map((s, i) => {
        const it = items[i]!;
        return (
          <article key={s.anchor} id={s.anchor} className={styles.item}>
            <div className={styles.main}>
              <h2>{it.title[locale]}</h2>
              <p className={styles.price}>{it.price[locale]}</p>
              <p>{it.body[locale]}</p>
              <div className={styles.cta}>
                <LocalizedLink locale={locale} href={`/calculateur?service=${s.service}`} className="btn fill">{ui('services.calc')}</LocalizedLink>
                <LocalizedLink locale={locale} href="/tarifs">{ui('services.seePrices')}</LocalizedLink>
              </div>
            </div>
            <div className={styles.prices}>
              {s.groups.map((grp) => (
                <section key={grp.key} aria-label={ui(grp.key)}>
                  <h3>{ui(grp.key)}</h3>
                  <dl>
                    {grp.rows.map((ri) => {
                      const r = pricing.groups[grp.g]!.rows[ri]!;
                      return (
                        <div key={r.label.fr} className={styles.row}>
                          <dt>{r.label[locale]}</dt>
                          <dd>
                            {r.kind === 'byCategory'
                              ? r.values.map((v, k) => <span key={k}><small>{cats[k]}</small> {cell(v, locale)}</span>)
                              : <span>{cell(r.value, locale)}</span>}
                          </dd>
                        </div>
                      );
                    })}
                  </dl>
                </section>
              ))}
            </div>
          </article>
        );
      })}
    </div>
  );
}
