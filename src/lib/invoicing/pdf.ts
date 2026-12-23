import { jsPDF } from 'jspdf';
import { money } from '@/lib/calculator/format';
import { METHOD_LABEL, type InvoiceRecord } from './types';
import { pct } from './tax';

const NAVY: [number, number, number] = [17, 17, 20];
const GOLD: [number, number, number] = [255, 214, 32];
const GRAY: [number, number, number] = [95, 95, 100];
const $ = (c: number) => money(c, 'fr').replace(/\u00a0/g, ' ').replace('\u2212', '-');
const frDate = (iso: string) => new Date(iso + 'T12:00:00').toLocaleDateString('fr-CA', { day: 'numeric', month: 'long', year: 'numeric' });

/** Lê o logo original (qualquer formato do navegador, ex. WebP) e devolve um PNG em data URL, sem redesenhar nem alterar o desenho. */
export async function loadLogoPng(src: string): Promise<{ data: string; w: number; h: number } | null> {
  try {
    const img = new Image();
    img.src = src;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = img.naturalWidth; c.height = img.naturalHeight;
    c.getContext('2d')!.drawImage(img, 0, 0);
    return { data: c.toDataURL('image/png'), w: c.width, h: c.height };
  } catch { return null; }
}

/** Gera a fatura em PDF (francês, exigido no Québec), A4. Função pura: sem rede; o logo vem por parâmetro. */
export function buildInvoicePdf(inv: InvoiceRecord, logo?: { data: string; w: number; h: number } | null): jsPDF {
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: false });
  doc.setProperties({ title: `Facture ${inv.number ?? 'brouillon'} — Pneu Privilège`, creator: 'Pneu Privilège' });
  const W = 210, M = 16;
  const iss = inv.issuer ?? {};
  let y = 14;

  // Cabeçalho: logo original à esquerda (proporção preservada)
  if (logo) {
    const h = 30, w = (logo.w / logo.h) * h;
    doc.addImage(logo.data, 'PNG', M, y, w, h);
  }
  doc.setTextColor(...NAVY);
  doc.setFont('helvetica', 'bold'); doc.setFontSize(24);
  doc.text('FACTURE', W - M, y + 8, { align: 'right' });
  doc.setFontSize(12);
  doc.text(inv.number ? `N° ${inv.number}` : 'Brouillon (non émise)', W - M, y + 15, { align: 'right' });
  doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.setTextColor(...GRAY);
  if (inv.issued_on) doc.text(`Date : ${frDate(inv.issued_on)}`, W - M, y + 21, { align: 'right' });
  if (inv.status === 'paid') {
    doc.setTextColor(20, 120, 60); doc.setFont('helvetica', 'bold'); doc.setFontSize(13);
    doc.text('PAYÉE', W - M, y + 28, { align: 'right' });
  } else if (inv.status === 'void') {
    doc.setTextColor(180, 30, 30); doc.setFont('helvetica', 'bold'); doc.setFontSize(13);
    doc.text('ANNULÉE', W - M, y + 28, { align: 'right' });
  }
  y += 38;
  doc.setDrawColor(...GOLD); doc.setLineWidth(1.2); doc.line(M, y, W - M, y);
  y += 8;

  // Fornecedor e cliente
  const block = (x: number, title: string, lines: string[]) => {
    doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.setTextColor(...GRAY); doc.text(title, x, y);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(10.5); doc.setTextColor(...NAVY);
    let yy = y + 5;
    for (const l of lines.filter(Boolean)) for (const part of doc.splitTextToSize(l, 80) as string[]) { doc.text(part, x, yy); yy += 5; }
    return yy;
  };
  const registered = inv.tax_registered;
  const supplier = [
    iss.legal_name ?? '', iss.trade_name && iss.trade_name !== iss.legal_name ? `(${iss.trade_name})` : '', iss.address ?? '', iss.phone ?? '', iss.email ?? '',
    iss.neq ? `NEQ : ${iss.neq}` : '', registered && iss.gst_number ? `N° TPS : ${iss.gst_number}` : '', registered && iss.qst_number ? `N° TVQ : ${iss.qst_number}` : '',
  ];
  const customer = [inv.customer_name, inv.customer_address, inv.customer_email ?? '', inv.vehicle ? `Véhicule : ${inv.vehicle}` : ''];
  const y1 = block(M, 'FOURNISSEUR', supplier);
  const y2 = block(W / 2 + 4, 'CLIENT', customer);
  y = Math.max(y1, y2) + 6;

  // Tabela de itens
  const cx = { desc: M + 2, qty: 122, unit: 152, amt: W - M - 2 };
  doc.setFillColor(...NAVY); doc.rect(M, y, W - 2 * M, 8, 'F');
  doc.setTextColor(255, 255, 255); doc.setFont('helvetica', 'bold'); doc.setFontSize(9.5);
  doc.text('Description', cx.desc, y + 5.5); doc.text('Qté', cx.qty, y + 5.5, { align: 'right' });
  doc.text('Prix unit.', cx.unit, y + 5.5, { align: 'right' }); doc.text('Montant', cx.amt, y + 5.5, { align: 'right' });
  y += 8;
  doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.setTextColor(...NAVY);
  for (const it of inv.invoice_items ?? []) {
    const lines = doc.splitTextToSize(it.description, 90) as string[];
    const h = Math.max(7, lines.length * 5 + 2);
    if (y + h > 255) { doc.addPage(); y = 20; }
    doc.text(lines, cx.desc, y + 5);
    doc.text(String(it.qty), cx.qty, y + 5, { align: 'right' });
    doc.text($(it.unit_cents), cx.unit, y + 5, { align: 'right' });
    doc.text($(it.line_cents ?? it.qty * it.unit_cents), cx.amt, y + 5, { align: 'right' });
    doc.setDrawColor(220, 220, 225); doc.setLineWidth(0.2); doc.line(M, y + h, W - M, y + h);
    y += h;
  }
  y += 6;

  // Totais
  const row = (label: string, value: string, bold = false) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal'); doc.setFontSize(bold ? 12 : 10.5); doc.setTextColor(...NAVY);
    doc.text(label, 128, y); doc.text(value, cx.amt, y, { align: 'right' }); y += bold ? 8 : 6;
  };
  if (y > 235) { doc.addPage(); y = 20; }
  row('Sous-total', $(inv.subtotal_cents));
  row(registered ? `TPS (${pct(inv.gst_rate_milli)})` : 'TPS', registered ? $(inv.gst_cents) : 'Non perçue');
  row(registered ? `TVQ (${pct(inv.qst_rate_milli)})` : 'TVQ', registered ? $(inv.qst_cents) : 'Non perçue');
  doc.setDrawColor(...GOLD); doc.setLineWidth(0.8); doc.line(126, y - 3, W - M, y - 3); y += 2;
  row(inv.status === 'paid' ? 'Total payé' : 'Total', $(inv.total_cents), true);
  if (inv.status === 'issued' && inv.paid_cents > 0) { row('Déjà payé', $(inv.paid_cents)); row('Solde à payer', $(inv.total_cents - inv.paid_cents), true); }

  // Pagamentos
  const pays = inv.payments ?? [];
  if (pays.length) {
    y += 2;
    doc.setFont('helvetica', 'bold'); doc.setFontSize(10); doc.setTextColor(...NAVY); doc.text('Paiements', M, y); y += 5;
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5);
    for (const p of pays) { doc.text(`${frDate(p.paid_on)} — ${METHOD_LABEL[p.method] ?? p.method}`, M, y); doc.text($(p.amount_cents), cx.amt, y, { align: 'right' }); y += 5; }
    if (pays.length === 1) { doc.setTextColor(...GRAY); doc.text(`Mode de paiement : ${METHOD_LABEL[pays[0]!.method] ?? pays[0]!.method}`, M, y + 1); y += 6; }
  }

  // Notas legais
  y += 4; doc.setFontSize(9); doc.setTextColor(...GRAY); doc.setFont('helvetica', 'normal');
  if (!registered) { doc.text('Petit fournisseur non inscrit aux fichiers de la TPS et de la TVQ.', M, y); y += 5; }
  if (inv.notes) for (const l of doc.splitTextToSize(inv.notes, W - 2 * M) as string[]) { doc.text(l, M, y); y += 4.5; }
  if (iss.footer_note) { doc.setFont('helvetica', 'bold'); doc.setFontSize(10.5); doc.setTextColor(...NAVY); doc.text(iss.footer_note, W / 2, 284, { align: 'center' }); }
  if (inv.status === 'draft') {
    doc.setTextColor(210, 210, 215); doc.setFont('helvetica', 'bold'); doc.setFontSize(70);
    doc.text('BROUILLON', W / 2, 160, { align: 'center', angle: 35 });
  }
  return doc;
}

export const invoiceFileName = (inv: Pick<InvoiceRecord, 'number'>) => `Facture-${inv.number ?? 'brouillon'}-Pneu-Privilege.pdf`;
