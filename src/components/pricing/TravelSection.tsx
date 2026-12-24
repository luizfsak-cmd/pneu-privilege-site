import { commercial, getUi } from '@/lib/content';
import { calculate, money, newVehicle } from '@/lib/calculator';
import type { Locale } from '@/types';
import { RichText } from '../ui/RichText';
import styles from './TravelSection.module.css';

const SAMPLE_KM = [3, 8, 15, 30];

/** Exemples de déplacement calculés avec la même engine que le calculateur (un seul déplacement par adresse). */
export function TravelSection({ locale }: { locale: Locale }) {
  const ui = getUi(locale);
  const rows = SAMPLE_KM.map((km) => {
    const r = calculate({ vehicles: [{ ...newVehicle(1), swap: true }], km, pending: false, coupon: null });
    return { km, travel: r.travel ?? 0, total: r.total };
  });
  void commercial;
  return (
    <div className={styles.travel}>
      <div>
        <p className={styles.formula}><RichText html={ui('travel.formula')} /></p>
        <p className="sub">{ui('travel.sub')}</p>
      </div>
      <div>
        <table className={styles.km}>
          <thead><tr><th scope="col">{ui('travel.th1')}</th><th scope="col">{ui('travel.th2')}</th><th scope="col">{ui('travel.th3')}</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.km}><th scope="row">{r.km} km</th><td>{money(r.travel, locale)}</td><td>{money(r.total, locale)}</td></tr>
            ))}
          </tbody>
        </table>
        <p className="fineprint">{ui('travel.note')}</p>
      </div>
    </div>
  );
}
