'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { INVOICE_HEADERS, LEDGER_HEADERS, PAYMENT_HEADERS, SUMMARY_HEADERS, invoiceRows, ledgerRows, monthlySummary, paymentRows, summaryRows, toCsvText, type PaymentRow } from '@/lib/invoicing/books';
import { parseCents } from '@/lib/invoicing/tax';
import type { InvoiceRecord, LedgerEntry } from '@/lib/invoicing/types';
import { download, downloadXlsx, errText, td, th, today, type Sb } from './shared';

const $ = (c: number) => (c / 100).toLocaleString('fr-CA', { style: 'currency', currency: 'CAD' });

/** Historique financier: paiements reçus, autres revenus, dépenses, résumé mensuel et exports pour la comptabilité. */
export function FinancePanel({ sb }: { sb: Sb }) {
  const [inv, setInv] = useState<InvoiceRecord[]>([]);
  const [pays, setPays] = useState<PaymentRow[]>([]);
  const [ledger, setLedger] = useState<LedgerEntry[]>([]);
  const [msg, setMsg] = useState('');
  const [f, setF] = useState({ kind: 'expense', occurred_on: today(), category: '', description: '', amount: '', gst: '', qst: '' });

  const load = useCallback(async () => {
    const [a, b, c] = await Promise.all([
      sb.from('invoices').select('*').neq('status', 'draft').order('issued_on', { ascending: false }),
      sb.from('payments').select('amount_cents, method, paid_on, note, invoices(number, customer_name)').order('paid_on', { ascending: false }),
      sb.from('ledger_entries').select('*').order('occurred_on', { ascending: false }),
    ]);
    if (a.error || b.error || c.error) { setMsg('Accès refusé ou erreur.'); return; }
    setInv(a.data as InvoiceRecord[]);
    setPays((b.data as unknown as { amount_cents: number; method: string; paid_on: string; note: string; invoices: { number: string | null; customer_name: string } | { number: string | null; customer_name: string }[] | null }[]).map((p) => {
      const i = Array.isArray(p.invoices) ? p.invoices[0] : p.invoices;
      return { invoice_number: i?.number ?? null, customer_name: i?.customer_name ?? '', amount_cents: p.amount_cents, method: p.method, paid_on: p.paid_on, note: p.note };
    }));
    setLedger(c.data as LedgerEntry[]);
  }, [sb]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- carga inicial
  useEffect(() => { void load(); }, [load]);

  const sum = useMemo(() => monthlySummary(inv, pays, ledger), [inv, pays, ledger]);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    const amount = parseCents(f.amount);
    if (!amount || amount <= 0 || !f.category.trim()) { setMsg('Indiquez une catégorie et un montant valide.'); return; }
    const { error } = await sb.rpc('admin_add_ledger', { p: { kind: f.kind, occurred_on: f.occurred_on, category: f.category, description: f.description, amount_cents: amount, gst_cents: parseCents(f.gst) ?? 0, qst_cents: parseCents(f.qst) ?? 0 } });
    setMsg(error ? errText(error) : 'Écriture ajoutée.');
    if (!error) { setF({ ...f, category: '', description: '', amount: '', gst: '', qst: '' }); await load(); }
  }
  async function del(id: string) {
    if (!window.confirm('Supprimer cette écriture ?')) return;
    const { error } = await sb.rpc('admin_delete_ledger', { p_id: id });
    setMsg(error ? errText(error) : 'Écriture supprimée.'); await load();
  }
  const exportXlsx = () => downloadXlsx(`comptabilite-pneu-privilege-${today()}.xlsx`, [
    { name: 'Résumé mensuel', headers: SUMMARY_HEADERS, rows: summaryRows(sum), moneyCols: [1, 2, 3, 4, 5, 6] },
    { name: 'Factures', headers: INVOICE_HEADERS, rows: invoiceRows(inv), moneyCols: [6, 7, 8, 9, 10, 11] },
    { name: 'Paiements', headers: PAYMENT_HEADERS, rows: paymentRows(pays), moneyCols: [4] },
    { name: 'Revenus et dépenses', headers: LEDGER_HEADERS, rows: ledgerRows(ledger), moneyCols: [4, 5, 6] },
  ]);
  const csv = (name: string, h: readonly string[], rows: string[][]) => download(`${name}-${today()}.csv`, new Blob([toCsvText(h, rows)], { type: 'text/csv;charset=utf-8' }));

  return (
    <div style={{ display: 'grid', gap: '1.5rem' }}>
      <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
        <h2 style={{ fontSize: 'var(--fs-2)', marginRight: 'auto' }}>Historique financier</h2>
        <button className="btn fill" onClick={() => void exportXlsx()}>Exporter Excel (comptabilité)</button>
        <button className="btn line" onClick={() => csv('factures', INVOICE_HEADERS, invoiceRows(inv))}>CSV factures</button>
        <button className="btn line" onClick={() => csv('paiements', PAYMENT_HEADERS, paymentRows(pays))}>CSV paiements</button>
        <button className="btn line" onClick={() => csv('revenus-depenses', LEDGER_HEADERS, ledgerRows(ledger))}>CSV revenus et dépenses</button>
      </div>
      <p role="status" aria-live="polite">{msg}</p>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
          <thead><tr>{['Mois', 'Paiements reçus', 'Autres revenus', 'Dépenses', 'Résultat net', 'TPS perçue', 'TVQ perçue'].map((h) => <th key={h} style={th}>{h}</th>)}</tr></thead>
          <tbody>
            {sum.rows.map((r) => <tr key={r.month}><td style={td}>{r.month}</td><td style={td}>{$(r.pay)}</td><td style={td}>{$(r.inc)}</td><td style={td}>{$(r.exp)}</td><td style={td}><b>{$(r.net)}</b></td><td style={td}>{$(r.gst)}</td><td style={td}>{$(r.qst)}</td></tr>)}
            <tr><td style={td}><b>Total</b></td><td style={td}><b>{$(sum.total.pay)}</b></td><td style={td}><b>{$(sum.total.inc)}</b></td><td style={td}><b>{$(sum.total.exp)}</b></td><td style={td}><b>{$(sum.total.net)}</b></td><td style={td}>{$(sum.total.gst)}</td><td style={td}>{$(sum.total.qst)}</td></tr>
          </tbody>
        </table>
      </div>
      <p className="fineprint">Tous les revenus doivent être comptabilisés et déclarés, qu’un client demande une facture ou paie comptant. Ces chiffres sont un outil de suivi: validez-les avec votre comptable.</p>

      <form onSubmit={add} style={{ display: 'grid', gap: '0.75rem', maxWidth: '48rem' }}>
        <h3>Ajouter un revenu ou une dépense</h3>
        <div className="two">
          <label className="f">Type<select value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value })}><option value="expense">Dépense</option><option value="income">Autre revenu</option></select></label>
          <label className="f">Date<input type="date" value={f.occurred_on} onChange={(e) => setF({ ...f, occurred_on: e.target.value })} required /></label>
        </div>
        <div className="two">
          <label className="f">Catégorie<input value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })} placeholder="Essence, outils, pneus achetés…" required /></label>
          <label className="f">Montant total ($)<input inputMode="decimal" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} required /></label>
        </div>
        <label className="f">Description<input value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></label>
        <div className="two">
          <label className="f">TPS incluse ($, facultatif)<input inputMode="decimal" value={f.gst} onChange={(e) => setF({ ...f, gst: e.target.value })} /></label>
          <label className="f">TVQ incluse ($, facultatif)<input inputMode="decimal" value={f.qst} onChange={(e) => setF({ ...f, qst: e.target.value })} /></label>
        </div>
        <button className="btn fill" type="submit" style={{ justifySelf: 'start' }}>Ajouter</button>
      </form>

      <div style={{ overflowX: 'auto' }}>
        <h3>Revenus et dépenses enregistrés</h3>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
          <thead><tr>{['Date', 'Type', 'Catégorie', 'Description', 'Montant', ''].map((h) => <th key={h} style={th}>{h}</th>)}</tr></thead>
          <tbody>
            {ledger.map((e) => <tr key={e.id}><td style={td}>{e.occurred_on}</td><td style={td}>{e.kind === 'income' ? 'Revenu' : 'Dépense'}</td><td style={td}>{e.category}</td><td style={td}>{e.description}</td><td style={td}>{$(e.amount_cents)}</td><td style={td}><button className="btn line" style={{ minHeight: 44 }} onClick={() => void del(e.id)}>Supprimer</button></td></tr>)}
            {!ledger.length && <tr><td style={td} colSpan={6}>Aucune écriture.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
