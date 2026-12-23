import { safeCell } from '@/lib/admin/export';
import { METHOD_LABEL, STATUS_LABEL, type InvoiceRecord, type LedgerEntry } from './types';

const n = (c: number) => (c / 100).toFixed(2);   // números reais no Excel/CSV (ponto decimal, sem símbolo)

export interface PaymentRow { invoice_number: string | null; customer_name: string; amount_cents: number; method: string; paid_on: string; note: string }

export const INVOICE_HEADERS = ['N° facture', 'Date', 'Client', 'Courriel', 'Véhicule', 'Statut', 'Sous-total', 'TPS', 'TVQ', 'Total', 'Payé', 'Solde'] as const;
export const PAYMENT_HEADERS = ['Date', 'N° facture', 'Client', 'Mode', 'Montant', 'Note'] as const;
export const LEDGER_HEADERS = ['Date', 'Type', 'Catégorie', 'Description', 'Montant (taxes incluses)', 'TPS payée/perçue', 'TVQ payée/perçue'] as const;
export const SUMMARY_HEADERS = ['Mois', 'Revenus (paiements reçus)', 'Autres revenus', 'Dépenses', 'Résultat net', 'TPS perçue (factures)', 'TVQ perçue (factures)'] as const;

export const invoiceRows = (inv: InvoiceRecord[]) => inv.filter((i) => i.status !== 'draft').map((i) => [
  i.number ?? '', i.issued_on ?? '', i.customer_name, i.customer_email ?? '', i.vehicle, STATUS_LABEL[i.status],
  n(i.subtotal_cents), n(i.gst_cents), n(i.qst_cents), n(i.total_cents), n(i.paid_cents), n(i.status === 'void' ? 0 : i.total_cents - i.paid_cents)].map(safeCell));

export const paymentRows = (p: PaymentRow[]) => p.map((x) => [x.paid_on, x.invoice_number ?? '', x.customer_name, METHOD_LABEL[x.method] ?? x.method, n(x.amount_cents), x.note].map(safeCell));

export const ledgerRows = (l: LedgerEntry[]) => l.map((e) => [e.occurred_on, e.kind === 'income' ? 'Revenu' : 'Dépense', e.category, e.description, n(e.amount_cents), n(e.gst_cents), n(e.qst_cents)].map(safeCell));

/** Resumo por mês (AAAA-MM): pagamentos recebidos + outras receitas − despesas; TPS/TVQ cobradas nas faturas emitidas no mês. */
export function monthlySummary(inv: InvoiceRecord[], pays: PaymentRow[], ledger: LedgerEntry[]) {
  const m = new Map<string, { pay: number; inc: number; exp: number; gst: number; qst: number }>();
  const get = (k: string) => { let v = m.get(k); if (!v) { v = { pay: 0, inc: 0, exp: 0, gst: 0, qst: 0 }; m.set(k, v); } return v; };
  for (const p of pays) get(p.paid_on.slice(0, 7)).pay += p.amount_cents;
  for (const e of ledger) { const v = get(e.occurred_on.slice(0, 7)); if (e.kind === 'income') v.inc += e.amount_cents; else v.exp += e.amount_cents; }
  for (const i of inv) if ((i.status === 'issued' || i.status === 'paid') && i.issued_on) { const v = get(i.issued_on.slice(0, 7)); v.gst += i.gst_cents; v.qst += i.qst_cents; }
  const rows = [...m.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => ({ month: k, ...v, net: v.pay + v.inc - v.exp }));
  const total = rows.reduce((t, r) => ({ pay: t.pay + r.pay, inc: t.inc + r.inc, exp: t.exp + r.exp, gst: t.gst + r.gst, qst: t.qst + r.qst, net: t.net + r.net }), { pay: 0, inc: 0, exp: 0, gst: 0, qst: 0, net: 0 });
  return { rows, total };
}
export const summaryRows = (s: ReturnType<typeof monthlySummary>) =>
  [...s.rows.map((r) => [r.month, n(r.pay), n(r.inc), n(r.exp), n(r.net), n(r.gst), n(r.qst)]), ['TOTAL', n(s.total.pay), n(s.total.inc), n(s.total.exp), n(s.total.net), n(s.total.gst), n(s.total.qst)]];

export function toCsvText(headers: readonly string[], rows: string[][]): string {
  const esc = (c: string) => (/[",\n\r;]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c);
  return '\ufeff' + [[...headers], ...rows].map((r) => r.map(esc).join(',')).join('\r\n') + '\r\n';
}
