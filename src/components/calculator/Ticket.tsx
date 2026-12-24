import { groupRows, money, kmText, vehicleName, itemName, discountLabel } from '@/lib/calculator';
import type { CalcResult } from '@/lib/calculator';
import { commercial } from '@/lib/content/core';
import type { Locale } from '@/types';
import styles from './Ticket.module.css';

type Strings = Record<string, string>;

/** Reçu de l'estimation (élément signature): lignes par véhicule, rabais, déplacement et total. */
export function Ticket({ r, locale, t, title, note }: { r: CalcResult; locale: Locale; t: Strings; title: string; note: string }) {
  const kmTxt = kmText(r.kmr, locale);
  const tl = t.travel + (r.hasPlan ? ` (${t.perVisit})` : '');
  const groups = groupRows(r.rows);
  return (
    <aside className={styles.ticket} aria-labelledby="ticket-h">
      <h3 id="ticket-h">{title}</h3>
      <table>
        <tbody>
          {groups.map((x) => (
            <GroupBlock key={x.first} x={x} locale={locale} t={t} />
          ))}
          {r.coupon && r.coupon.c > 0 && (
            <tr className={styles.disc}><td>{t.cpnRow} ({r.coupon.code})</td><td>{money(-r.coupon.c, locale)}</td></tr>
          )}
          {r.pending ? (
            <tr><td>{tl}<span className={styles.d}>{t.tpendNote}</span></td><td>{t.tpend}</td></tr>
          ) : (
            <tr><td>{tl}{r.started && <span className={styles.d}>{money(commercial.travel.baseCents, locale) + ' ' + t.tdet!.replace('{km}', kmTxt)}</span>}</td><td>{money(r.travel ?? 0, locale)}</td></tr>
          )}
          {r.hasPlan ? (
            <>
              <tr className={styles.st}><td>{t.s1}</td><td>{money(r.total1, locale)}</td></tr>
              <tr className={styles.st}><td>{t.s2}<span className={styles.d}>{t.s2d}</span></td><td>{money(r.total2, locale)}</td></tr>
              <tr className={styles.total}><td>{t.s12}</td><td>{money(r.total, locale)}</td></tr>
            </>
          ) : (
            <tr className={styles.total}><td>{t.total}</td><td>{money(r.total, locale)}</td></tr>
          )}
          {r.onreq.length > 0 && <tr className={styles.req2}><td colSpan={2}>{t.onreqnote}{r.onreq.map((n) => `${t.veh} ${n}`).join(', ')}</td></tr>}
        </tbody>
      </table>
      <p className={styles.note}>{note}</p>
      <p className="sr-only" role="status" aria-live="polite">{t.barTot}: {money(r.total, locale)}{r.pending ? ' +' : ''}</p>
    </aside>
  );
}

function GroupBlock({ x, locale, t }: { x: ReturnType<typeof groupRows>[number]; locale: Locale; t: Strings }) {
  return (
    <>
      <tr><td className={styles.vh} colSpan={2}>{vehicleName(x, locale)}</td></tr>
      {!x.items.length && <tr><td colSpan={2} className={styles.none}><span className={styles.d}>{t.none}</span></td></tr>}
      {x.items.map((i) => (
        <tr key={i.k}>
          <td>{itemName(i, locale)}{x.n > 1 && i.c != null && <span className={styles.d}>{x.n} × {money(i.c, locale)}</span>}</td>
          <td>{i.c == null ? t.onreqS : money(i.c * x.n, locale)}</td>
        </tr>
      ))}
      {x.items.length > 0 && (
        <>
          <tr className={styles.st}><td>{t.sub}</td><td>{money(x.sub, locale)}</td></tr>
          {x.S > 0 && <tr><td>{t.plan2}</td><td>{money(x.S, locale)}</td></tr>}
          {x.disc > 0 && <tr className={styles.disc}><td>{discountLabel(x.kind, locale)}</td><td>{money(-x.disc, locale)}</td></tr>}
          {x.planLost && <tr className={styles.req2}><td colSpan={2}>{t.planBest}</td></tr>}
        </>
      )}
    </>
  );
}
