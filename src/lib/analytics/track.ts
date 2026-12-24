/**
 * Medição de audiência (GA4) com consentimento prévio. Regras:
 * - Nenhum dado pessoal é enviado: só nomes de eventos fixos e parâmetros de uma lista curta (valores curtos, sem e-mail/telefone).
 * - Sem consentimento (ou sem ID de medição), `track()` não faz nada.
 */
export const CONSENT_KEY = 'pp-consent';
export const CONSENT_EVENT = 'pp-consent-change';
export const CONSENT_OPEN_EVENT = 'pp-consent-open';
export const CONSENT_MAX_AGE_MS = 395 * 24 * 3600 * 1000;   // revalidar o consentimento a cada ~13 meses

export type ConsentState = 'granted' | 'denied' | null;

declare global {
  interface Window { dataLayer?: unknown[]; gtag?: (...a: unknown[]) => void; __ppGaReady?: boolean }
}

export function readConsent(): ConsentState {
  try {
    const raw = window.localStorage.getItem(CONSENT_KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as { a?: string; t?: number };
    if ((v.a !== 'granted' && v.a !== 'denied') || typeof v.t !== 'number' || Date.now() - v.t > CONSENT_MAX_AGE_MS) return null;
    return v.a;
  } catch { return null; }
}

export function writeConsent(a: 'granted' | 'denied') {
  try { window.localStorage.setItem(CONSENT_KEY, JSON.stringify({ a, t: Date.now() })); } catch { /* armazenamento indisponível: a escolha vale só nesta página */ }
  window.dispatchEvent(new CustomEvent(CONSENT_EVENT, { detail: a }));
}

const ALLOWED = new Set(['location', 'method', 'language', 'page_path', 'page_location', 'page_title', 'value', 'currency', 'vehicles', 'services', 'item_id', 'coupon_type']);
const PII = /@|\d{3}[\s.-]?\d{3}[\s.-]?\d{4}/;

/** Remove parâmetros fora da lista, valores longos e qualquer coisa parecida com e-mail/telefone. */
export function sanitizeParams(p: Record<string, unknown> = {}): Record<string, string | number | boolean> {
  const out: Record<string, string | number | boolean> = {};
  for (const [k, v] of Object.entries(p)) {
    if (!ALLOWED.has(k)) continue;
    if (typeof v === 'number' || typeof v === 'boolean') out[k] = v;
    else if (typeof v === 'string' && v.length <= 100 && !PII.test(v)) out[k] = v;
  }
  return out;
}

export function track(name: string, params?: Record<string, unknown>) {
  if (typeof window === 'undefined' || !window.__ppGaReady || !window.gtag || readConsent() !== 'granted') return;
  window.gtag('event', name, sanitizeParams(params));
}
