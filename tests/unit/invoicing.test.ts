import { describe, expect, it } from 'vitest';
import { buildInvoicePdf } from '@/lib/invoicing/pdf';
import { computeTotals, parseCents, centsToInput, pct } from '@/lib/invoicing/tax';
import { invoiceRows, ledgerRows, monthlySummary, paymentRows, toCsvText, INVOICE_HEADERS } from '@/lib/invoicing/books';
import type { InvoiceRecord, LedgerEntry } from '@/lib/invoicing/types';

const base: InvoiceRecord = {
  id: '1', number: '2027-0001', status: 'paid', customer_name: 'Jean Tremblay', customer_email: 'jean@example.com', customer_address: '1 rue Plan, Montréal', vehicle: 'Civic 2018', notes: '',
  issued_on: '2027-04-15', tax_registered: false, gst_rate_milli: 0, qst_rate_milli: 0, subtotal_cents: 9500, gst_cents: 0, qst_cents: 0, total_cents: 9500, paid_cents: 9500,
  issuer: { legal_name: 'Fournisseur Test', trade_name: 'Pneu Privilège', address: 'Montréal', footer_note: 'Merci de votre confiance !' }, created_at: '2027-04-15T10:00:00Z',
  invoice_items: [{ description: 'Changement de 4 roues', qty: 1, unit_cents: 8000, line_cents: 8000 }, { description: 'Déplacement', qty: 1, unit_cents: 1500, line_cents: 1500 }],
  payments: [{ amount_cents: 9500, method: 'cash', paid_on: '2027-04-15' }],
};

describe('cálculo de impostos (espelha o SQL)', () => {
  it('não inscrito: sem impostos', () => expect(computeTotals([{ qty: 1, unit_cents: 8000 }, { qty: 1, unit_cents: 1500 }], { registered: false, gstMilli: 5000, qstMilli: 9975 })).toEqual({ subtotal: 9500, gst: 0, qst: 0, total: 9500 }));
  it('inscrito: mesmos valores dos testes de banco', () => {
    const o = { registered: true, gstMilli: 5000, qstMilli: 9975 };
    expect(computeTotals([{ qty: 1, unit_cents: 8000 }, { qty: 1, unit_cents: 1500 }], o)).toEqual({ subtotal: 9500, gst: 475, qst: 948, total: 10923 });
    expect(computeTotals([{ qty: 3, unit_cents: 1099 }], o)).toEqual({ subtotal: 3297, gst: 165, qst: 329, total: 3791 });
    expect(computeTotals([{ qty: 1, unit_cents: 10000 }, { qty: 1, unit_cents: -1000 }], o).total).toBe(10348);
  });
  it('parseCents / formatação', () => {
    expect(['12,50', '12.5', '1 250,00', '-10', 'abc', '1,234'].map(parseCents)).toEqual([1250, 1250, 125000, -1000, null, null]);
    expect(centsToInput(1250)).toBe('12,50'); expect(pct(9975)).toBe('9,975 %'); expect(pct(5000)).toBe('5 %');
  });
});

describe('PDF da fatura', () => {
  const text = (inv: InvoiceRecord) => buildInvoicePdf(inv).output();
  it('é um PDF válido com número, cliente, itens, valores e nota de pequeno fornecedor', () => {
    const s = text(base);
    expect(s.startsWith('%PDF-')).toBe(true);
    for (const t of ['FACTURE', '2027-0001', 'Jean Tremblay', 'Changement de 4 roues', '95,00 $', 'Non perçue', 'PAY', 'Petit fournisseur non inscrit', 'Fournisseur Test', 'Merci de votre confiance']) expect(s).toContain(t);
    expect(s).not.toContain('N° TPS');
  });
  it('inscrito: mostra TPS/TVQ com taxas e números', () => {
    const s = text({ ...base, tax_registered: true, gst_rate_milli: 5000, qst_rate_milli: 9975, gst_cents: 475, qst_cents: 948, total_cents: 10923, issuer: { ...base.issuer, gst_number: '123456789 RT0001', qst_number: '1234567890 TQ0001' } });
    for (const t of ['TPS \\(5 %\\)', 'TVQ \\(9,975 %\\)', '4,75 $', '9,48 $', '109,23 $', '123456789 RT0001', '1234567890 TQ0001']) expect(s).toContain(t);
    expect(s).not.toContain('Petit fournisseur');
  });
  it('rascunho tem marca d’água; emitida em aberto mostra o saldo', () => {
    expect(text({ ...base, status: 'draft', number: null })).toContain('BROUILLON');
    const s = text({ ...base, status: 'issued', paid_cents: 4000, payments: [{ amount_cents: 4000, method: 'etransfer', paid_on: '2027-04-16' }] });
    expect(s).toContain('Solde'); expect(s).toContain('55,00 $');
  });
  it('várias páginas com muitos itens', () => {
    const many = { ...base, invoice_items: Array.from({ length: 60 }, (_, i) => ({ description: `Service ${i}`, qty: 1, unit_cents: 100, line_cents: 100 })) };
    expect(buildInvoicePdf(many).getNumberOfPages()).toBeGreaterThan(1);
  });
});

describe('exportação contábil', () => {
  const ledger: LedgerEntry[] = [
    { id: 'a', kind: 'expense', occurred_on: '2027-04-10', category: 'Essence', description: '=CMD()', amount_cents: 6000, gst_cents: 261, qst_cents: 521 },
    { id: 'b', kind: 'income', occurred_on: '2027-05-02', category: 'Vente de pneus', description: '', amount_cents: 10000, gst_cents: 0, qst_cents: 0 },
  ];
  const pays = [{ invoice_number: '2027-0001', customer_name: 'Jean Tremblay', amount_cents: 9500, method: 'cash', paid_on: '2027-04-15', note: '' }];
  it('linhas com números reais e proteção contra fórmulas', () => {
    expect(invoiceRows([base, { ...base, status: 'draft' }])).toHaveLength(1);
    expect(invoiceRows([base])[0]!.slice(6)).toEqual(['95.00', '0.00', '0.00', '95.00', '95.00', '0.00']);
    expect(ledgerRows(ledger)[0]![3]).toBe("'=CMD()");
    expect(paymentRows(pays)[0]).toEqual(['2027-04-15', '2027-0001', 'Jean Tremblay', 'Comptant', '95.00', '']);
  });
  it('resumo mensal: receitas − despesas e impostos cobrados', () => {
    const s = monthlySummary([{ ...base, status: 'issued' }], pays, ledger);
    expect(s.rows.map((r) => [r.month, r.pay, r.inc, r.exp, r.net])).toEqual([['2027-04', 9500, 0, 6000, 3500], ['2027-05', 0, 10000, 0, 10000]]);
    expect(s.total.net).toBe(13500);
  });
  it('CSV com BOM e cabeçalho', () => {
    const c = toCsvText(INVOICE_HEADERS, invoiceRows([base]));
    expect(c.startsWith('\ufeffN° facture,Date')).toBe(true);
  });
});
