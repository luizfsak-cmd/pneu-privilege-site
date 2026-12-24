'use client';
import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import {
  buildMessage, calculate, clean, groupRows, isClosedDay, kmText, money, resolveCoupon, totalVehicles, zoneState, MAX_VEHICLES, ZONE_KM,
} from '@/lib/calculator';
import type { AppliedCoupon } from '@/lib/calculator';
import { isIssuedCodeFormat, validateRemoteCoupon } from '@/lib/promo/api';
import type { CouponConfig } from '@/content/schemas';
import { showToast } from '@/lib/toast';
import type { Locale } from '@/types';
import { Ticket } from './Ticket';
import { VehicleCard } from './VehicleCard';
import { initialVState, vehicleReducer } from './state';
import { track } from '@/lib/analytics/track';
import { useDistance } from './useDistance';
import styles from './Calculator.module.css';

type Strings = Record<string, string | string[]>;
interface Props {
  locale: Locale;
  strings: Strings;
  ui: Record<string, string>;
  contact: { whatsapp: string; email: string };
  coupons: CouponConfig;
  demo: boolean;
  /** URL da função `promo` (cupons individuais validados no servidor). Vazia = só cupons locais. */
  promoApiUrl?: string;
}

export function Calculator({ locale, strings, ui, contact, coupons, demo, promoApiUrl = '' }: Props) {
  const t = strings as Record<string, string>;
  const times = strings.times as string[];
  const [vs, dispatch] = useReducer(vehicleReducer, undefined, initialVState);
  const addrRef = useRef<HTMLInputElement>(null);
  const postRef = useRef<HTMLInputElement>(null);
  const focus = useMemo(() => ({ addr: () => addrRef.current?.focus(), post: () => postRef.current?.focus() }), []);
  const dist = useDistance(focus);

  // formulaire
  const [name, setName] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState(0);
  const [notes, setNotes] = useState('');
  const [ref, setRef] = useState('');
  const [refPhone, setRefPhone] = useState('');
  const [status, setStatus] = useState('');
  const [invalid, setInvalid] = useState<{ name?: boolean; addr?: boolean; date?: boolean }>({});
  const [minDate, setMinDate] = useState<string | undefined>(undefined);
  // coupon
  const [codeInput, setCodeInput] = useState('');
  const [coupon, setCoupon] = useState<AppliedCoupon | null>(null);
  const [pendingCode, setPendingCode] = useState('');
  const [cpnMsg, setCpnMsg] = useState('');
  const [typing, setTyping] = useState(false);
  const typingTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [preselected, setPreselected] = useState(false);

  const allCoupons = useMemo(() => (demo ? { ...coupons, DEMO10: { pct: 10 } } : coupons), [coupons, demo]);

  useEffect(() => {
    const d = new Date();
    /* eslint-disable react-hooks/set-state-in-effect -- lecture de window au montage (export statique) */
    setMinDate(`${d.getFullYear()}-${('0' + (d.getMonth() + 1)).slice(-2)}-${('0' + d.getDate()).slice(-2)}`);
    const s = new URLSearchParams(window.location.search).get('service');
    if (s === 'swap' || s === 'mount' || s === 'repair' || s === 'plan') { dispatch({ t: 'preselect', service: s }); setPreselected(true); }
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  const r = useMemo(() => calculate({ vehicles: vs.vehicles, km: dist.km, pending: dist.pending, coupon }), [vs.vehicles, dist.km, dist.pending, coupon]);
  const zs = zoneState(dist.km, dist.pending, vs.vehicles);
  const closed = isClosedDay(date);
  const svcOk = vs.vehicles.every((v) => (r.rows.find((x) => x.v === v)?.items.length ?? 0) > 0);
  const formOk = clean(name).length > 1 && clean(dist.addr).length > 3;
  const ready = { form: formOk, svc: svcOk, zone: zs.ok, day: !closed, all: formOk && svcOk && zs.ok && !closed };

  // Medição: estimativa completa (serviços, zona, dia e dados mínimos válidos). Só envia valor, nº de veículos e tipos de serviço: nada pessoal.
  const quoteKey = ready.all ? `${r.total}|${vs.vehicles.length}|${r.rows.flatMap((x) => x.items.map((i) => i.k)).join(',')}` : '';
  const lastQuote = useRef('');
  useEffect(() => {
    if (!quoteKey || quoteKey === lastQuote.current) return;
    const timer = setTimeout(() => {
      lastQuote.current = quoteKey;
      track('quote_calculated', { value: Math.round(r.total) / 100, currency: 'CAD', vehicles: vs.vehicles.length, services: [...new Set(r.rows.flatMap((x) => x.items.map((i) => i.k)))].join(',') });
    }, 1500);
    return () => clearTimeout(timer);
  }, [quoteKey]);   // eslint-disable-line react-hooks/exhaustive-deps -- só a chave resume o orçamento

  const message = useMemo(() => buildMessage({
    locale, vehicles: vs.vehicles, km: dist.km, kmSrc: dist.kmSrc, pending: dist.pending, coupon, pendingCode,
    form: { name, date, time, notes, ref, refPhone }, fullAddress: dist.fullAddress, addressConfirmed: dist.confirmed, location: dist.mapLocation,
  }), [locale, vs.vehicles, dist.km, dist.kmSrc, dist.pending, coupon, pendingCode, name, date, time, notes, ref, refPhone, dist.fullAddress, dist.confirmed, dist.mapLocation]);

  const waHref = `https://wa.me/${contact.whatsapp}?text=${encodeURIComponent(message)}`;
  const mailHref = `mailto:${contact.email}?subject=${encodeURIComponent(t.mail!)}&body=${encodeURIComponent(message)}`;

  const guard = (e: React.MouseEvent) => {
    if (dist.busy) { e.preventDefault(); setStatus(t.dWait!); return; }
    if (ready.all) { setStatus(''); setInvalid({}); return; }
    e.preventDefault();
    setStatus(!ready.svc ? t.nosvc! : !ready.zone ? t.zoneBad! : !ready.day ? t.dayBad! : t.bad!);
    setInvalid({ name: !clean(name), addr: !clean(dist.addr), date: !ready.day });
    if (!ready.svc) document.querySelector<HTMLInputElement>('[data-card] input[type=checkbox]')?.focus();
    else if (!ready.zone) addrRef.current?.focus();
    else if (!ready.day) document.getElementById('r-date')?.focus();
    else (name.length > 1 ? addrRef.current : document.getElementById('r-name'))?.focus();
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(message); setStatus(t.okc!); }
    catch { const ta = document.createElement('textarea'); ta.value = message; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); setStatus(t.okc!); } catch { /* indisponible */ } document.body.removeChild(ta); }
  };

  const applyCoupon = async (override?: string) => {
    const res = resolveCoupon(override ?? codeInput, allCoupons);
    setCodeInput(res.code);
    if (res.status === 'empty') { setCoupon(null); setPendingCode(''); setCpnMsg(t.cpnEmpty!); }
    else if (res.status === 'expired') { setCoupon(null); setPendingCode(''); setCpnMsg(t.cpnExp!); }
    else if (res.status === 'ok') { setCoupon(res.coupon); setPendingCode(''); setCpnMsg(t.cpnOk!.replace('{c}', res.code)); track('coupon_applied', { method: 'public_code' }); }
    else if (promoApiUrl && isIssuedCodeFormat(res.code)) {
      // Código individual (PP-… / RF-…): validado e consumido só no servidor; o navegador nunca decide sozinho.
      setCoupon(null); setPendingCode(''); setCpnMsg(ui['calc.cpnChecking']!);
      const r = await validateRemoteCoupon(res.code, promoApiUrl);
      if (!r.ok && r.status !== 422) setCpnMsg(ui['calc.cpnNetwork']!);
      else if (r.ok && r.data.valid && r.data.pct) {
        setCoupon({ code: res.code, pct: r.data.pct, amt: 0 }); track('coupon_applied', { method: 'personal_code' });
        setCpnMsg(ui['calc.cpnRemote']!.replace('{c}', res.code).replace('{p}', String(r.data.pct)));
      } else { setPendingCode(res.code); setCpnMsg(t.cpnBad!); }
    }
    else { setCoupon(null); setPendingCode(res.code); setCpnMsg(t.cpnBad!); }
  };
  // Link do e-mail: /calculateur/?coupon=PP-… aplica o código automaticamente (validação no servidor).
  const autoApplied = useRef(false);
  useEffect(() => {
    if (autoApplied.current) return;
    const c = new URLSearchParams(window.location.search).get('coupon');
    if (!c) return;
    autoApplied.current = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- código vindo da URL, lido na montagem (export estático)
    void applyCoupon(c);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const removeCoupon = () => { setCoupon(null); setPendingCode(''); setCodeInput(''); setCpnMsg(''); };

  // barre mobile masquée pendant la saisie (clavier ouvert), avec délai pour ne pas perdre le clic
  const onFocusIn = (e: React.FocusEvent) => { if ((e.target as HTMLElement).matches('input,select,textarea')) { clearTimeout(typingTimer.current); setTyping(true); } };
  const onFocusOut = (e: React.FocusEvent) => {
    if ((e.target as HTMLElement).matches('input,select,textarea')) { clearTimeout(typingTimer.current); typingTimer.current = setTimeout(() => { if (!document.activeElement?.matches('input,select,textarea')) setTyping(false); }, 350); }
  };
  useEffect(() => () => clearTimeout(typingTimer.current), []);

  const totalV = totalVehicles(vs.vehicles);
  const kmTxt = kmText(dist.km, locale);
  const distMsg = dist.dstat ? t[dist.dstat.key]!.replace('{km}', dist.dstat.km != null ? kmText(dist.dstat.km, locale) : '') : '';
  const netOf = useCallback((id: number) => groupRows(r.rows).find((g) => g.v.id === id)?.net ?? 0, [r.rows]);
  const dateNoteId = 'r-datenote';

  return (
    <div className={styles.root} onFocus={onFocusIn} onBlur={onFocusOut}>
      <div className={styles.layout}>
        <div className={styles.builder}>
          {preselected && <p className={styles.pre} role="status">{ui['calc.preselected']}</p>}

          <section aria-labelledby="st1" className={styles.step}>
            <h2 id="st1" className={styles.stepH}><span className={styles.n} aria-hidden="true">1</span>{ui['calc.step1']}</h2>
            <div className={styles.cards}>
              {vs.vehicles.map((v, i) => (
                <VehicleCard key={v.id} v={v} index={i} count={vs.vehicles.length} locale={locale} t={t} others={totalV - v.qty} net={netOf(v.id)} canRemove={vs.vehicles.length > 1}
                  onPatch={(patch) => dispatch({ t: 'set', id: v.id, patch })} onRemove={() => dispatch({ t: 'remove', id: v.id })} />
              ))}
            </div>
            <button type="button" className="btn line" id="addveh" disabled={totalV >= MAX_VEHICLES} onClick={() => dispatch({ t: 'add' })}>+ {t.add}</button>
            <p className="hint" role="status">{totalV >= MAX_VEHICLES ? t.max : ''}</p>
          </section>

          <section aria-labelledby="st2" className={styles.step}>
            <h2 id="st2" className={styles.stepH}><span className={styles.n} aria-hidden="true">2</span>{ui['calc.step2']}</h2>
            <label className="f" htmlFor="r-addr">{ui['calc.addr']}
              <input ref={addrRef} id="r-addr" type="text" maxLength={160} autoComplete="street-address" required value={dist.addr} aria-invalid={invalid.addr || undefined} aria-describedby="dist-status"
                onChange={(e) => dist.setAddr(e.target.value)} onBlur={dist.commit} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void dist.lookup(); } }} />
            </label>
            <label className="f" htmlFor="r-post">{ui['calc.post']}
              <input ref={postRef} id="r-post" type="text" maxLength={7} autoComplete="postal-code" placeholder="H1V 3R2" autoCapitalize="characters" value={dist.post}
                onChange={(e) => dist.setPost(e.target.value)} onBlur={dist.commit} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void dist.lookup(); } }} />
            </label>
            <div className={styles.btns2}>
              <button type="button" className="btn line" id="dist-go" disabled={dist.busy} onClick={() => void dist.lookup()}>{ui['calc.distGo']}</button>
              <button type="button" className="btn line" id="dist-gps" disabled={dist.busy} onClick={() => void dist.useGps()}>{ui['calc.distGps']}</button>
            </div>
            {dist.loc && !dist.busy && !(dist.fullAddress !== dist.lastAddr && dist.loc.src === 'addr') && (
              <div className={styles.confirm} id="addr-confirm">
                <p id="addr-found">{dist.loc.src === 'gps' && !dist.loc.label ? t.foundGps : (dist.confirmed ? t.foundOk! : t.foundQ!).replace('{a}', dist.loc.label || dist.fullAddress)}</p>
                <div className={styles.btns2}>
                  {!dist.confirmed && <button type="button" className="btn fill" id="addr-ok" disabled={!clean(dist.addr)} onClick={dist.confirm}>{ui['calc.addrOk']}</button>}
                  <button type="button" className="btn line" id="addr-fix" onClick={dist.fix}>{ui['calc.addrFix']}</button>
                </div>
              </div>
            )}
            <p className="status" id="dist-status" role="status" aria-live="polite">{distMsg}</p>
            {dist.kmSrc !== 'route' && !dist.dstat && <p className={styles.dflt}>{t.dflt}</p>}
            {zs.over && <p id="zone-warn" role="alert" className={`${styles.zone} ${zs.ok ? styles.info : styles.bad}`}>{zs.fleet ? t.zoneFleet : t.zoneBad}</p>}
            <p className="hint">{ui['calc.distHint']}</p>
            <label className="f" htmlFor="km">{ui['calc.kmLabel']}: <b id="kmv">{kmTxt}</b> {ui['calc.kmUnit']}
              <input id="km" type="range" min={0} max={dist.sliderMax} step={0.5} value={dist.km} onChange={(e) => dist.onSlider(parseFloat(e.target.value))} />
            </label>
            <div className={styles.rr}><span>0 km</span><span><span id="kmmax">{dist.sliderMax}</span> km</span></div>
            <p className="hint">{ui['calc.kmHint']}</p>
          </section>

          <section aria-labelledby="st3" className={styles.step}>
            <h2 id="st3" className={styles.stepH}><span className={styles.n} aria-hidden="true">3</span>{ui['calc.step3']}</h2>
            <div className={styles.cpnRow}>
              <label className="f" htmlFor="cpn-code">{ui['calc.cpnLabel']}
                <input id="cpn-code" type="text" maxLength={32} autoComplete="off" autoCapitalize="characters" spellCheck={false} value={codeInput} aria-describedby="cpn-status"
                  onChange={(e) => setCodeInput(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void applyCoupon(); } }} />
              </label>
              <button type="button" className="btn line" id="cpn-apply" onClick={() => void applyCoupon()}>{ui['calc.cpnApply']}</button>
              {(coupon || pendingCode) && <button type="button" className="btn line" id="cpn-rm" onClick={removeCoupon}>{ui['calc.cpnRemove']}</button>}
            </div>
            <p className="hint">{ui['calc.cpnHint']}</p>
            <p className="status" id="cpn-status" role="status" aria-live="polite">{cpnMsg}</p>
          </section>
        </div>

        <div className={styles.side}>
          <Ticket r={r} locale={locale} t={t} title={ui['calc.ticket']!} note={ui['calc.ticketNote']!} />
        </div>
      </div>

      <form id="request" className={styles.req} onSubmit={(e) => e.preventDefault()} noValidate aria-labelledby="req-h">
        <h2 id="req-h" className={styles.stepH}><span className={styles.n} aria-hidden="true">4</span>{ui['calc.step4']}</h2>
        <p className="fineprint">{ui['calc.reqNote']}</p>
        <label className="f" htmlFor="r-name">{ui['calc.name']}
          <input id="r-name" type="text" maxLength={80} autoComplete="name" required value={name} aria-invalid={invalid.name || undefined} aria-describedby="r-status" onChange={(e) => { setName(e.target.value); if (invalid.name) setInvalid((v) => ({ ...v, name: false })); }} />
        </label>
        <div className="two">
          <label className="f" htmlFor="r-date">{ui['calc.date']}
            <input id="r-date" type="date" min={minDate} value={date} aria-invalid={(invalid.date && closed) || undefined} aria-describedby={dateNoteId} onChange={(e) => { setDate(e.target.value); setInvalid((v) => ({ ...v, date: false })); }} />
          </label>
          <label className="f" htmlFor="r-time">{ui['calc.time']}
            <select id="r-time" value={time} onChange={(e) => setTime(Number(e.target.value))}>{times.map((x, i) => <option key={i} value={i}>{x}</option>)}</select>
          </label>
        </div>
        <fieldset className={styles.refbox}>
          <legend>{ui['calc.refTitle']}</legend>
          <div className="two">
            <label className="f" htmlFor="r-ref">{ui['calc.refName']}<input id="r-ref" type="text" maxLength={60} autoComplete="off" value={ref} onChange={(e) => setRef(e.target.value)} /></label>
            <label className="f" htmlFor="r-refphone">{ui['calc.refPhone']}<input id="r-refphone" type="tel" inputMode="tel" maxLength={20} autoComplete="off" aria-describedby="r-refnote" value={refPhone} onChange={(e) => setRefPhone(e.target.value)} /></label>
          </div>
          <p className="fineprint" id="r-refnote">{ui['calc.refNote']}</p>
        </fieldset>
        <label className="f" htmlFor="r-notes">{ui['calc.notes']}<textarea id="r-notes" maxLength={300} value={notes} onChange={(e) => setNotes(e.target.value)} /></label>
        <p className="fineprint" id={dateNoteId}>{ui['calc.dateNote']}</p>
        <p className="status" id="r-status" role="status" aria-live="polite">{status}</p>
        <div className={styles.actions}>
          <a className="btn fill" id="r-wa" href={waHref} target="_blank" rel="noopener noreferrer" aria-disabled={!ready.all || undefined} onClick={guard}>{ui['calc.sendWa']}{demo && <span className={styles.badge}>{ui['calc.demo']}</span>}</a>
          <a className="btn line" id="r-mail" href={mailHref} aria-disabled={!ready.all || undefined} onClick={guard}>{ui['calc.sendMail']}{demo && <span className={styles.badge}>{ui['calc.demo']}</span>}</a>
          <button className="btn line" id="r-copy" type="button" onClick={copy}>{ui['calc.copy']}</button>
        </div>
      </form>

      <div className={styles.bar} data-hidden={typing} aria-hidden={typing || undefined}>
        <div className={styles.tot}><small>{t.barTot}</small><b id="bar-total">{money(r.total, locale)}{r.pending ? ' +' : ''}</b></div>
        <a className="btn fill" id="bar-go" href="#request" tabIndex={typing ? -1 : undefined}>{t.barGo}</a>
      </div>
    </div>
  );
}
void showToast; void ZONE_KM;
