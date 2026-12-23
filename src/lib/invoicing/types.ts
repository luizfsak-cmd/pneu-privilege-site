export interface IssuerSettings {
  legal_name: string; trade_name: string; address: string; phone: string; email: string; neq: string;
  gst_number: string; qst_number: string; tax_registered: boolean; gst_rate_milli: number; qst_rate_milli: number; footer_note: string;
}
export interface InvoiceItem { description: string; qty: number; unit_cents: number; line_cents?: number }
export interface Payment { amount_cents: number; method: string; paid_on: string; note?: string }
export interface InvoiceRecord {
  id: string; number: string | null; status: 'draft' | 'issued' | 'paid' | 'void';
  customer_name: string; customer_email: string | null; customer_address: string; vehicle: string; notes: string;
  issued_on: string | null; tax_registered: boolean; gst_rate_milli: number; qst_rate_milli: number;
  subtotal_cents: number; gst_cents: number; qst_cents: number; total_cents: number; paid_cents: number;
  issuer: Partial<IssuerSettings> | null; created_at: string;
  invoice_items?: InvoiceItem[]; payments?: Payment[];
}
export interface LedgerEntry { id: string; kind: 'income' | 'expense'; occurred_on: string; category: string; description: string; amount_cents: number; gst_cents: number; qst_cents: number }
export const METHOD_LABEL: Record<string, string> = { cash: 'Comptant', etransfer: 'Virement Interac', card: 'Carte', cheque: 'Chèque', other: 'Autre' };
export const STATUS_LABEL: Record<InvoiceRecord['status'], string> = { draft: 'Brouillon', issued: 'Émise (impayée)', paid: 'Payée', void: 'Annulée' };
