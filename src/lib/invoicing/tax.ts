import type { InvoiceItem } from './types';

/** Espelha exatamente o cálculo SQL (`_invoice_recalc`): imposto = round(subtotal × taxa), taxas em milésimos de % (5000 = 5,000 %). */
export function computeTotals(items: Pick<InvoiceItem, 'qty' | 'unit_cents'>[], o: { registered: boolean; gstMilli: number; qstMilli: number }) {
  const subtotal = items.reduce((s, i) => s + i.qty * i.unit_cents, 0);
  const gst = o.registered ? Math.round((subtotal * o.gstMilli) / 100000) : 0;
  const qst = o.registered ? Math.round((subtotal * o.qstMilli) / 100000) : 0;
  return { subtotal, gst, qst, total: subtotal + gst + qst };
}

/** "12,50" | "12.5" | "1 250,00" -> centavos (null se inválido). Aceita sinal negativo (descontos). */
export function parseCents(v: string): number | null {
  const s = v.replace(/\s/g, '').replace(',', '.');
  if (!/^-?\d+(\.\d{1,2})?$/.test(s)) return null;
  return Math.round(parseFloat(s) * 100);
}
export const centsToInput = (c: number) => (c / 100).toFixed(2).replace('.', ',');
export const pct = (milli: number) => Number((milli / 1000).toFixed(3)).toString().replace('.', ',') + ' %';
