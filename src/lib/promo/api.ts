import { PROMO_API_URL } from './config';

export type PromoResult<T> = { ok: true; data: T } | { ok: false; status: number; error: string; fields?: string[] };

/** Chamada à Edge Function `promo`. Nunca lança: erros de rede viram { ok:false }. */
export async function promoCall<T>(body: Record<string, unknown>, url = PROMO_API_URL, signal?: AbortSignal): Promise<PromoResult<T>> {
  if (!url) return { ok: false, status: 0, error: 'disabled' };
  try {
    const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal, cache: 'no-store' });
    const j = (await r.json().catch(() => ({}))) as Record<string, unknown>;
    if (!r.ok) return { ok: false, status: r.status, error: String(j.error ?? 'error'), fields: Array.isArray(j.fields) ? (j.fields as string[]) : undefined };
    return { ok: true, data: j as T };
  } catch {
    return { ok: false, status: 0, error: 'network' };
  }
}

export interface RemoteCoupon { valid: boolean; kind?: 'welcome' | 'referral'; pct?: number; code?: string }

/** Formato aceito pelo servidor; evita chamadas inúteis para códigos manuais (BIENVENUE10 etc.). */
export const isIssuedCodeFormat = (code: string) => /^(PP-[A-Z0-9]{10}|RF-[A-Z0-9]{8})$/.test(code);

export function validateRemoteCoupon(code: string, url = PROMO_API_URL) {
  return promoCall<RemoteCoupon>({ action: 'validate', code }, url);
}
