import { site } from '@/lib/content/core';

/** URL da Edge Function `promo`. Vazia = recurso desligado (nenhum modal, nenhuma coleta). */
export const PROMO_API_URL: string = (process.env.NEXT_PUBLIC_PROMO_API_URL || site.promoApi.url || '').replace(/\/$/, '');

export const STORAGE = { dismissed: 'pp-promo-dismissed', registered: 'pp-registered', shownVisit: 'pp-promo-shown' } as const;
