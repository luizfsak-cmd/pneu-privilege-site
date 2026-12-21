import type { Locale } from '@/types';

/** Formata centavos: "85,00 $" (FR) ou "$85.00" (EN). Negativos usam o sinal menos (−). */
export function money(c: number, l: Locale): string {
  const s = (Math.abs(c) / 100).toFixed(2);
  return l === 'fr' ? (c < 0 ? '−' : '') + s.replace('.', ',') + ' $' : (c < 0 ? '−$' : '$') + s;
}

export const kmText = (km: number, l: Locale) => String(km).replace('.', l === 'fr' ? ',' : '.');

/** Remove caracteres de controle e espaços repetidos (entradas do usuário em mensagens). */
export function clean(v: unknown): string {
  return String(v ?? '').replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim();
}
