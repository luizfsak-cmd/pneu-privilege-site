import type { CouponConfig } from '@/content/schemas';
import type { AppliedCoupon } from './types';

/** Data local AAAA-MM-JJ. */
export function todayStr(d = new Date()): string {
  return `${d.getFullYear()}-${('0' + (d.getMonth() + 1)).slice(-2)}-${('0' + d.getDate()).slice(-2)}`;
}

type Def = CouponConfig[string];

/** Retorna o desconto ativo hoje, ou null se expirado. `steps` = descontos cumulativos, cada um com seu fim. */
export function activeDef(c: Def, today: string): { pct: number; amt: number } | null {
  if (c.until && today > c.until) return null;
  if (c.steps) {
    let p = 0;
    c.steps.forEach((x) => { if (!x.until || today <= x.until) p += x.pct || 0; });
    return p > 0 ? { pct: Math.min(p, c.max || 100), amt: 0 } : null;
  }
  return { pct: c.pct || 0, amt: c.amt || 0 };
}

export const normalizeCode = (raw: string) => raw.toUpperCase().replace(/[^A-Z0-9_-]/g, '');

export type CouponResult =
  | { status: 'empty'; code: '' }
  | { status: 'expired'; code: string }
  | { status: 'ok'; code: string; coupon: AppliedCoupon }
  | { status: 'unknown'; code: string };

/** Cupons definidos no cliente NÃO são um mecanismo seguro contra fraude: o desconto é sempre confirmado pela empresa. */
export function resolveCoupon(raw: string, coupons: CouponConfig, today = todayStr()): CouponResult {
  const code = normalizeCode(raw);
  if (!code) return { status: 'empty', code: '' };
  const c = coupons[code];
  if (!c) return { status: 'unknown', code };
  const a = activeDef(c, today);
  if (!a) return { status: 'expired', code };
  return { status: 'ok', code, coupon: { code, pct: a.pct, amt: a.amt } };
}
