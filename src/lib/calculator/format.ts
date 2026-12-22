import type { Locale } from '@/types';

/**
 * Formata centavos. FR "85,00 $" · EN "$85.00" · PT "$85,00" · ES "$85.00". Negativos usam o sinal menos (−).
 * (Valores sempre em dólares canadenses; só a apresentação muda por idioma.)
 */
export function money(c: number, l: Locale): string {
  const s = (Math.abs(c) / 100).toFixed(2);
  const neg = c < 0 ? '−' : '';
  if (l === 'fr') return neg + s.replace('.', ',') + ' $';
  return neg + '$' + (l === 'pt' ? s.replace('.', ',') : s);
}

export const kmText = (km: number, l: Locale) => String(km).replace('.', l === 'fr' || l === 'pt' ? ',' : '.');

/** Remove caracteres de controle e espaços repetidos (entradas do usuário em mensagens). */
export function clean(v: unknown): string {
  return String(v ?? '').replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim();
}
