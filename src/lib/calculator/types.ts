import type { Category, TpKind } from '@/types';

export interface Vehicle {
  id: number;
  cat: Category;
  desc: string;
  swap: boolean;
  mount: boolean;
  bal: boolean;
  rf: boolean;
  plan: boolean;
  qty: number;
  plug: boolean;
  plugQ: number;
  valve: boolean;
  valveQ: number;
  tp: TpKind;
  tpQ: number;
  sys: boolean;
}

/** Cupom ativo hoje (resultado de resolver o código). `amt` em centavos. */
export interface AppliedCoupon {
  code: string;
  pct: number;
  amt: number;
}

export interface CalcInput {
  vehicles: Vehicle[];
  km: number;
  pending: boolean;
  coupon: AppliedCoupon | null;
}

export type ItemKey = 'swap' | 'mount' | 'bal' | 'rf' | 'plug' | 'valve' | 'sys' | `tp_${Exclude<TpKind, ''>}`;

export interface CalcItem {
  k: ItemKey;
  q: number;
  /** centavos; null = preço sob consulta */
  c: number | null;
  /** serviço sazonal (entra no plano anual) */
  s?: boolean;
}

export type DiscountKind = '' | 'fleet' | 'second' | 'plan';

export interface CalcRow {
  v: Vehicle;
  i: number;
  items: CalcItem[];
  sub: number;
  S: number;
  disc: number;
  kind: DiscountKind;
  d1: number;
  d2: number;
  net1: number;
  net2: number;
  net: number;
  planLost?: boolean;
}

export interface CalcResult {
  coupon: { code: string; c1: number; c2: number; c: number } | null;
  rows: CalcRow[];
  kmr: number;
  travel: number | null;
  /** false enquanto nenhum serviço foi escolhido (deslocamento zerado). */
  started: boolean;
  pending: boolean;
  services: number;
  hasPlan: boolean;
  total1: number;
  total2: number;
  total: number;
  /** números (1-based) dos veículos com item "sob consulta" */
  onreq: number[];
}

export interface GroupedRow {
  v: Vehicle;
  i: number;
  first: number;
  last: number;
  n: number;
  items: CalcItem[];
  unit: number;
  sub: number;
  S: number;
  disc: number;
  kind: DiscountKind;
  net: number;
  planLost: boolean;
}
