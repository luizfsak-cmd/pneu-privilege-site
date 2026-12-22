import { calculatorStrings } from '@/lib/content/core';
import type { Category, Locale } from '@/types';
import { calculate, groupRows, zoneState } from './engine';
import { clean, kmText, money } from './format';
import type { AppliedCoupon, CalcItem, GroupedRow, Vehicle } from './types';

export const CATEGORY_LABEL: Record<Category, Record<Locale, string>> = {
  car: { fr: 'Auto', en: 'Car', pt: 'Carro', es: 'Auto' },
  suv: { fr: 'VUS / fourgonnette', en: 'SUV / van', pt: 'SUV / van', es: 'SUV / van' },
  truck: { fr: 'Camionnette', en: 'Pickup', pt: 'Picape', es: 'Camioneta (pickup)' },
};

/** Textos da calculadora no idioma pedido. */
export const tx = (l: Locale) => calculatorStrings[l] as Record<string, string> & { times: never; timeTxt: never };
const tstr = (l: Locale, k: string): string => String((calculatorStrings[l] as Record<string, unknown>)[k] ?? '');
const tarr = (l: Locale, k: string): string[] => (calculatorStrings[l] as Record<string, unknown>)[k] as string[];

export function vehicleName(r: GroupedRow, l: Locale): string {
  const desc = clean(r.v.desc);
  const cat = CATEGORY_LABEL[r.v.cat][l] + (desc ? ` (${desc})` : '');
  if (r.n > 1) return `${tstr(l, 'vehs')} ${r.first + 1}–${r.last + 1} (×${r.n}) — ${cat}`;
  return `${tstr(l, 'veh')} ${r.i + 1} — ${cat}`;
}

export function itemName(x: CalcItem, l: Locale): string {
  return (x.q > 1 ? `${x.q} × ` : '') + tstr(l, x.k);
}

export function discountLabel(kind: GroupedRow['kind'], l: Locale): string {
  return tstr(l, kind === 'plan' ? 'planDisc' : kind === 'fleet' ? 'fleet' : 'second');
}

export interface MessageForm {
  name: string;
  /** 'AAAA-MM-JJ' ou '' */
  date: string;
  /** 0 = qualquer hora, 1 manhã, 2 tarde, 3 fim do dia */
  time: number;
  notes: string;
  ref: string;
  refPhone: string;
}

export interface MessageInput {
  locale: Locale;
  vehicles: Vehicle[];
  km: number;
  kmSrc: 'manual' | 'route';
  pending: boolean;
  coupon: AppliedCoupon | null;
  /** código digitado que não foi reconhecido (validado manualmente pela empresa) */
  pendingCode: string;
  form: MessageForm;
  /** endereço completo (rua + código postal) */
  fullAddress: string;
  addressConfirmed: boolean;
  /** link do mapa (GPS ou endereço localizado) */
  location: { src: 'gps' | 'addr'; lat: number; lon: number } | null;
}

/** Monta a mensagem de WhatsApp/e-mail. Idêntica ao comportamento legado (ver tests/fixtures/legacy-messages.json). */
export function buildMessage(m: MessageInput): string {
  const l = m.locale;
  const T = (k: string) => tstr(l, k);
  const r = calculate({ vehicles: m.vehicles, km: m.km, pending: m.pending, coupon: m.coupon });
  const o: string[] = [];
  const tm = m.form.time || 0;
  const d = m.form.date;
  o.push(T('hello'), '');
  o.push(`${T('nm')}: ${clean(m.form.name)}`);
  o.push(`${T('addr')}: ${m.fullAddress} (${m.addressConfirmed ? T('lConf') : T('lCheck')})`);
  if (m.location) {
    o.push(`${m.location.src === 'gps' ? T('lLinkG') : T('lLinkA')}: https://www.google.com/maps/search/?api=1&query=${m.location.lat.toFixed(5)},${m.location.lon.toFixed(5)}`);
  }
  o.push(T('oneTrip').charAt(0).toUpperCase() + T('oneTrip').slice(1) + '.');
  o.push(`${T('date')}: ${d || T('tbd')}${tm ? ', ' + tarr(l, 'timeTxt')[tm] : ''}`);
  groupRows(r.rows).forEach((x) => {
    o.push('', `== ${vehicleName(x, l).toUpperCase()} ==`);
    x.items.forEach((i) => {
      o.push(`- ${itemName(i, l)}${x.n > 1 && i.c != null ? ` (${x.n} × ${money(i.c, l)})` : ''}: ${i.c == null ? T('onreq') : money(i.c * x.n, l)}`);
    });
    o.push(`${T('sub')}: ${money(x.sub, l)}`);
    if (x.S > 0) o.push(`- ${T('plan2')}: ${money(x.S, l)}`);
    if (x.disc) o.push(`${discountLabel(x.kind, l)}: ${money(-x.disc, l)}`);
    if (x.disc || x.S > 0) o.push(`${x.S > 0 ? T('netvP') : T('netv')}: ${money(x.net, l)}`);
  });
  const kmTxt = kmText(r.kmr, l);
  const zs = zoneState(m.km, m.pending, m.vehicles);
  if (zs.over && zs.fleet) o.push('', T('zoneFleetMsg'));
  if (r.coupon && r.coupon.c > 0) o.push('', `${T('cpnRow')} (${r.coupon.code}): ${money(-r.coupon.c, l)}`);
  else if (m.pendingCode) o.push('', `${T('cpnMsg')}: ${m.pendingCode} (${T('cpnPend')})`);
  const pv = r.hasPlan ? ` / ${T('perVisit')}` : '';
  if (r.pending) o.push('', `${T('travel')} (${T('oneTrip')}): ${T('tpendMsg')}`);
  else o.push('', `${T('travel')} (${kmTxt} km ${m.kmSrc === 'route' ? T('kmRoute') : T('kmMan')}, ${T('oneTrip')}${pv}): ${money(r.travel ?? 0, l)}`);
  if (r.hasPlan) { o.push(`${T('s1')}: ${money(r.total1, l)}`); o.push(`${T('s2')}: ${money(r.total2, l)}`); o.push(T('v2')); }
  o.push(`${r.pending ? (r.hasPlan ? T('estP2') : T('estP')) : (r.hasPlan ? T('est2') : T('est'))}: ${money(r.total, l)} (${T('taxes')})`);
  if (r.onreq.length) o.push(T('onreqnote') + r.onreq.map((n) => `${T('veh')} ${n}`).join(', '));
  const rf = clean(m.form.ref);
  const rp = clean(m.form.refPhone);
  if (rf || rp) o.push('', `${T('refL')}: ${[rf, rp].filter(Boolean).join(' — ')}`);
  const n = clean(m.form.notes);
  if (n) o.push('', `${T('notes')}: ${n}`);
  return o.join('\n');
}
