'use client';
import { CATEGORY_LABEL, MAX_QTY, MAX_VEHICLES, money, commercialPrices } from '@/lib/calculator';
import { commercial } from '@/lib/content/core';
import type { Vehicle } from '@/lib/calculator';
import type { Category, Locale } from '@/types';
import styles from './VehicleCard.module.css';

type Strings = Record<string, string>;
interface Props {
  v: Vehicle;
  index: number;
  count: number;
  locale: Locale;
  t: Strings;
  /** soma de veículos nos outros cartões */
  others: number;
  net: number;
  canRemove: boolean;
  onPatch: (patch: Partial<Vehicle>) => void;
  onRemove: () => void;
}

export function VehicleCard({ v, index, locale, t, others, net, canRemove, onPatch, onRemove }: Props) {
  const P = commercialPrices;
  const c = v.cat;
  const main = v.swap || v.mount;
  const id = (k: string) => `v${v.id}-${k}`;

  const renderOpt = ({ k, price, priceTxt, off, hint, qty }: { k: 'swap' | 'mount' | 'bal' | 'rf' | 'plan' | 'plug' | 'valve' | 'sys'; price?: number; priceTxt?: string; off?: boolean; hint?: string; qty?: { key: 'plugQ' | 'valveQ'; max: number } }) => (
    <div className={`${styles.opt} ${off ? styles.off : ''}`} key={k}>
      <label className="chk" htmlFor={id(k)}>
        <input id={id(k)} type="checkbox" checked={v[k]} disabled={off} aria-describedby={hint ? id(k + '-h') : undefined} onChange={(e) => onPatch({ [k]: e.target.checked } as Partial<Vehicle>)} />
        <span>{t[k]}{hint && <span className="hint" id={id(k + '-h')}>{hint}</span>}</span>
      </label>
      <span className={styles.pr}>{priceTxt ?? (price === -1 ? t.onreqS : price != null ? money(price, locale) : '')}</span>
      {qty && v[k] && (
        <div className={styles.qtyRow}>
          <label htmlFor={id(k + 'q')}>{t.qty}</label>
          <input id={id(k + 'q')} type="number" min={1} max={qty.max} inputMode="numeric" value={v[qty.key]} onChange={(e) => onPatch({ [qty.key]: e.target.value === '' ? 1 : Number(e.target.value) } as Partial<Vehicle>)} />
        </div>
      )}
    </div>
  );

  return (
    <fieldset className={styles.card} data-card={v.id}>
      <legend className={styles.legend}>
        <span>{t.veh} {index + 1}</span>
        {canRemove && <button type="button" className={styles.rm} onClick={onRemove} aria-label={`${t.rm} ${t.veh} ${index + 1}`}>{t.rm}</button>}
      </legend>
      <p className={styles.grp}><b>{t.grpVeh}</b></p>
      <div className="two">
        <label className="f" htmlFor={id('cat')}>{t.cat}
          <select id={id('cat')} value={c} onChange={(e) => onPatch({ cat: e.target.value as Category })}>
            {(Object.keys(CATEGORY_LABEL) as Category[]).map((k) => <option key={k} value={k}>{CATEGORY_LABEL[k][locale]}</option>)}
          </select>
        </label>
        <label className="f" htmlFor={id('desc')}>{t.desc}
          <input id={id('desc')} type="text" maxLength={40} value={v.desc} onChange={(e) => onPatch({ desc: e.target.value })} />
        </label>
      </div>
      <p className={styles.grp}><b>{t.blkSvc}</b> — {t.grpMain}</p>
      <div className={styles.opts}>
        {renderOpt({ k: 'swap' , price: P.swap[c] , hint: t.ex1  })}
        {renderOpt({ k: 'mount' , price: P.mount[c]  })}
      </div>
      <p className={styles.grp}><b>{t.grpAdd}</b></p>
      <div className={styles.opts}>
        {renderOpt({ k: 'bal' , price: P.bal[c] , off: v.mount , hint: v.mount ? t.inc1 : undefined  })}
        {renderOpt({ k: 'rf' , price: P.rf , off: !main , hint: !main ? t.rf1 : undefined  })}
        {renderOpt({ k: 'plan', priceTxt: `−${commercial.discounts.annualPlanPct} %` , off: !main , hint: !main ? t.planOff : t.planHint  })}
        {renderOpt({ k: 'plug' , price: P.plug , qty: { key: 'plugQ', max: MAX_QTY.plug }  })}
        {renderOpt({ k: 'valve' , price: P.valve , off: v.sys , hint: v.sys ? t.inc2 : undefined , qty: { key: 'valveQ', max: MAX_QTY.valve }  })}
        <div className={`${styles.opt} ${v.sys ? styles.off : ''}`}>
          <label htmlFor={id('tp')} className={styles.tpLabel}>{t.tp}{v.sys && <span className="hint">{t.inc2}</span>}</label>
          <span className={styles.pr} />
          <div className={styles.qtyRow}>
            <select id={id('tp')} value={v.tp} disabled={v.sys} onChange={(e) => onPatch({ tp: e.target.value as Vehicle['tp'] })}>
              <option value="">{t.tp_none}</option>
              <option value="install">{t.tp_install} — {money(P.tp.install, locale)}</option>
              <option value="program">{t.tp_program} — {money(P.tp.program, locale)}</option>
              <option value="both">{t.tp_both} — {money(P.tp.both, locale)}</option>
            </select>
            {v.tp && (<><label htmlFor={id('tpq')}>{t.qty}</label><input id={id('tpq')} type="number" min={1} max={MAX_QTY.tp} inputMode="numeric" value={v.tpQ} onChange={(e) => onPatch({ tpQ: e.target.value === '' ? 1 : Number(e.target.value) })} /></>)}
          </div>
        </div>
        {renderOpt({ k: 'sys' , price: -1  })}
      </div>
      <div className={styles.qty}>
        <label className="f" htmlFor={id('qty')}>{t.qtyL}
          <input id={id('qty')} type="number" min={1} max={Math.max(1, MAX_VEHICLES - others)} inputMode="numeric" value={v.qty} onChange={(e) => onPatch({ qty: e.target.value === '' ? 1 : Number(e.target.value) })} />
        </label>
        <p className="hint">{t.qtyH}</p>
      </div>
      <p className={styles.vsub}><span>{t.netv}</span><b>{money(net, locale)}</b></p>
    </fieldset>
  );
}
