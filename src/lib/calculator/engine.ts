/**
 * Engine de cálculo pura (sem React, sem DOM). Portada do comportamento legado:
 * os testes de caracterização (tests/fixtures/legacy-calc.json) garantem resultados idênticos.
 * Todos os valores monetários estão em centavos.
 */
import { commercial } from '@/lib/content/core';
import type { CalcInput, CalcItem, CalcResult, CalcRow, GroupedRow, Vehicle } from './types';

const P = commercial.prices;
export const commercialPrices = P;
const D = commercial.discounts;
export const MAX_VEHICLES = commercial.limits.maxVehicles;
export const MAX_QTY = commercial.limits.maxQty;
export const ZONE_KM = commercial.travel.maxKm;
export const FLEET_ZONE = commercial.travel.fleetExceptionOver;

export function clampQ(n: unknown, max: number): number {
  const v = parseInt(String(n), 10);
  return Number.isNaN(v) ? 1 : Math.max(1, Math.min(max, v));
}

export function newVehicle(id: number): Vehicle {
  return {
    id, cat: 'car', desc: '', swap: false, mount: false, bal: false, rf: false, plan: false, qty: 1,
    plug: false, plugQ: 1, valve: false, valveQ: 1, tp: '', tpQ: 1, sys: false,
  };
}

/** Regras de compatibilidade entre serviços (nunca cobrar em duplicidade). Retorna uma cópia. */
export function normalize(input: Vehicle): Vehicle {
  const v = { ...input };
  if (v.mount) { v.swap = false; v.bal = false; }
  if (!v.swap && !v.mount) { v.plan = false; v.rf = false; }
  if (v.sys) { v.tp = ''; v.valve = false; }
  v.qty = clampQ(v.qty, MAX_VEHICLES);
  v.plugQ = clampQ(v.plugQ, MAX_QTY.plug);
  v.valveQ = clampQ(v.valveQ, MAX_QTY.valve);
  v.tpQ = clampQ(v.tpQ, MAX_QTY.tp);
  return v;
}

export function vehicleItems(v: Vehicle): CalcItem[] {
  const c = v.cat;
  const a: CalcItem[] = [];
  if (v.swap) a.push({ k: 'swap', q: 1, c: P.swap[c], s: true });
  if (v.mount) a.push({ k: 'mount', q: 1, c: P.mount[c], s: true });
  if (v.bal) a.push({ k: 'bal', q: 1, c: P.bal[c], s: true });
  if (v.rf) a.push({ k: 'rf', q: 1, c: P.rf, s: true });
  if (v.plug) a.push({ k: 'plug', q: v.plugQ, c: P.plug * v.plugQ });
  if (v.valve) a.push({ k: 'valve', q: v.valveQ, c: P.valve * v.valveQ });
  if (v.tp) a.push({ k: `tp_${v.tp}`, q: v.tpQ, c: P.tp[v.tp] * v.tpQ });
  if (v.sys) a.push({ k: 'sys', q: 1, c: null });
  return a;
}

export function totalVehicles(vehicles: Vehicle[]): number {
  return vehicles.reduce((a, v) => a + (parseInt(String(v.qty), 10) || 1), 0);
}

/** Subtotais por veículo, descontos, deslocamento (uma vez) e total. */
export function calculate(st: CalcInput): CalcResult {
  const exp: Vehicle[] = [];
  st.vehicles.forEach((v) => {
    const n = Math.max(1, Math.min(MAX_VEHICLES, parseInt(String(v.qty), 10) || 1));
    for (let k = 0; k < n; k++) exp.push(v);
  });
  const rows: CalcRow[] = exp.map((v, i) => {
    const items = vehicleItems(v);
    let sub = 0;
    items.forEach((x) => { if (x.c != null) sub += x.c; });
    let S = 0;
    if (v.plan && (v.swap || v.mount)) items.forEach((x) => { if (x.s && x.c != null) S += x.c; });
    return { v, i, items, sub, S, disc: 0, kind: '', d1: 0, d2: 0, net1: 0, net2: 0, net: 0 };
  });
  // Deslocamento só conta quando o cliente começa a calcular (ao menos um serviço escolhido).
  const started = rows.some((r) => r.items.length > 0);
  const pend = !!st.pending && started;
  const priced = rows.filter((r) => r.sub > 0);
  if (priced.length >= D.fleetMinVehicles) {
    priced.forEach((r) => { r.disc = Math.round((r.sub * D.fleetPct) / 100); r.kind = 'fleet'; });
  } else if (priced.length >= 2) {
    let top = priced[0]!;
    priced.forEach((r) => { if (r.sub > top.sub) top = r; });
    priced.forEach((r) => { if (r !== top) { r.disc = Math.round((r.sub * D.secondVehiclePct) / 100); r.kind = 'second'; } });
  }
  const kmr = Math.round((st.km || 0) * 10) / 10;
  const travel = pend ? null : !started ? 0 : commercial.travel.baseCents + Math.round(kmr * commercial.travel.perKmCents);
  let s1 = 0;
  let s2 = 0;
  let hasPlan = false;
  rows.forEach((r) => {
    if (r.S > 0) {
      hasPlan = true;
      const pd = Math.round((r.S * 2 * D.annualPlanPct) / 100);
      if (pd > r.disc) { r.kind = 'plan'; r.disc = pd; r.d1 = Math.round(pd / 2); r.d2 = pd - r.d1; }
      else { r.d1 = r.disc; r.d2 = 0; r.planLost = true; }
    } else r.d1 = r.disc;
    r.net1 = r.sub - r.d1;
    r.net2 = r.S > 0 ? r.S - r.d2 : 0;
    r.net = r.net1 + r.net2;
    s1 += r.net1;
    s2 += r.net2;
  });
  let c1 = 0;
  let c2 = 0;
  const cp = st.coupon;
  if (cp) {
    if (cp.pct) { c1 = Math.round((s1 * cp.pct) / 100); c2 = hasPlan ? Math.round((s2 * cp.pct) / 100) : 0; }
    else if (cp.amt) { c1 = Math.min(cp.amt, s1); c2 = hasPlan ? Math.min(cp.amt - c1, s2) : 0; }
  }
  const t1 = s1 - c1 + (travel ?? 0);
  const t2 = hasPlan ? s2 - c2 + (travel ?? 0) : 0;
  return {
    coupon: cp ? { code: cp.code, c1, c2, c: c1 + c2 } : null,
    rows, kmr, travel, started, pending: pend, services: s1 + s2, hasPlan, total1: t1, total2: t2, total: t1 + t2,
    onreq: rows.filter((r) => r.items.some((x) => x.c == null)).map((r) => r.i + 1),
  };
}

/** Agrupa veículos idênticos consecutivos (mesmo cartão, quantidade n) numa linha multiplicada. */
export function groupRows(rows: CalcRow[]): GroupedRow[] {
  const g: GroupedRow[] = [];
  rows.forEach((r) => {
    const l = g[g.length - 1];
    if (l && l.v === r.v) {
      l.n++; l.last = r.i; l.sub += r.sub; l.S += r.S; l.disc += r.disc; l.net += r.net;
      if (r.disc) l.kind = r.kind;
      if (r.planLost) l.planLost = true;
    } else {
      g.push({ v: r.v, i: r.i, first: r.i, last: r.i, n: 1, items: r.items, unit: r.sub, sub: r.sub, S: r.S, disc: r.disc, kind: r.disc ? r.kind : '', net: r.net, planLost: !!r.planLost });
    }
  });
  return g;
}

/** Estado da zona de atendimento: acima de 100 km só é permitido para frotas de mais de 10 veículos. */
export function zoneState(km: number, pending: boolean, vehicles: Vehicle[]) {
  const over = !pending && km > ZONE_KM;
  const fleet = totalVehicles(vehicles) > FLEET_ZONE;
  return { over, fleet, ok: !over || fleet };
}

/** Domingo? Aceita 'AAAA-MM-JJ'. Datas vazias/inválidas não são domingo. */
export function isClosedDay(dateStr: string): boolean {
  if (!dateStr) return false;
  const p = dateStr.split('-').map(Number);
  if (p.length !== 3 || p.some((n) => Number.isNaN(n))) return false;
  return new Date(p[0]!, p[1]! - 1, p[2]!).getDay() === commercial.hours.closedWeekday;
}
