'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { buildInvoicePdf, invoiceFileName, loadLogoPng } from '@/lib/invoicing/pdf';
import { centsToInput, computeTotals, parseCents } from '@/lib/invoicing/tax';
import { METHOD_LABEL, STATUS_LABEL, type InvoiceRecord, type IssuerSettings } from '@/lib/invoicing/types';
import logo from '@/assets/logo.webp';
import { SUPABASE_KEY, SUPABASE_URL, download, errText, td, th, today, type Sb } from './shared';

const $ = (c: number) => (c / 100).toLocaleString('fr-CA', { style: 'currency', currency: 'CAD' });
interface Line { description: string; qty: string; unit: string }
interface Form { id: string | null; customer_id: string | null; customer_name: string; customer_email: string; customer_address: string; vehicle: string; notes: string; lines: Line[] }
const blank = (): Form => ({ id: null, customer_id: null, customer_name: '', customer_email: '', customer_address: '', vehicle: '', notes: '', lines: [{ description: '', qty: '1', unit: '' }] });
interface Cust { id: string; first_name: string; last_name: string; email: string }

/** Factures: rascunho → « Approuver et émettre » (número sequencial, aparece no espaço do cliente) → pagamentos / PDF / e-mail. */
export function InvoicesPanel({ sb, settings }: { sb: Sb; settings: IssuerSettings | null }) {
  const [list, setList] = useState<InvoiceRecord[]>([]);
  const [custs, setCusts] = useState<Cust[]>([]);
  const [form, setForm] = useState<Form | null>(null);
  const [filter, setFilter] = useState('all');
  const [q, setQ] = useState('');
  const [msg, setMsg] = useState('');
  const [payFor, setPayFor] = useState<InvoiceRecord | null>(null);
  const [pay, setPay] = useState({ amount: '', method: 'cash', on: today(), note: '' });

  const load = useCallback(async () => {
    const { data, error } = await sb.from('invoices').select('*, invoice_items(description, qty, unit_cents, line_cents, position), payments(amount_cents, method, paid_on, note)').order('created_at', { ascending: false }).limit(1000);
    if (error) { setMsg('Accès refusé ou erreur.'); return; }
    setList((data as InvoiceRecord[]).map((i) => ({ ...i, invoice_items: [...(i.invoice_items ?? [])].sort((a, b) => ((a as { position?: number }).position ?? 0) - ((b as { position?: number }).position ?? 0)) })));
    const c = await sb.from('customers').select('id, first_name, last_name, email').order('last_name').limit(2000);
    if (!c.error) setCusts(c.data as Cust[]);
  }, [sb]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- carga inicial
  useEffect(() => { void load(); }, [load]);

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return list.filter((i) => (filter === 'all' || i.status === filter) && (!s || [i.number, i.customer_name, i.customer_email, i.vehicle].some((v) => (v ?? '').toLowerCase().includes(s))));
  }, [list, filter, q]);

  const reg = !!settings?.tax_registered;
  const parsed = form?.lines.map((l) => ({ qty: parseInt(l.qty, 10), unit: parseCents(l.unit) })) ?? [];
  const valid = !!form && form.customer_name.trim() !== '' && form.lines.length > 0 && form.lines.every((l, i) => l.description.trim() !== '' && Number.isInteger(parsed[i]!.qty) && parsed[i]!.qty > 0 && parsed[i]!.unit !== null);
  const totals = computeTotals((form?.lines ?? []).map((_, i) => ({ qty: parsed[i]!.qty || 0, unit_cents: parsed[i]!.unit ?? 0 })), { registered: reg, gstMilli: settings?.gst_rate_milli ?? 5000, qstMilli: settings?.qst_rate_milli ?? 9975 });

  function edit(i: InvoiceRecord) {
    setForm({ id: i.id, customer_id: null, customer_name: i.customer_name, customer_email: i.customer_email ?? '', customer_address: i.customer_address, vehicle: i.vehicle, notes: i.notes,
      lines: (i.invoice_items ?? []).map((l) => ({ description: l.description, qty: String(l.qty), unit: centsToInput(l.unit_cents) })) });
  }
  async function save(): Promise<string | null> {
    if (!form || !valid) { setMsg('Complétez le client et chaque ligne (description, quantité, prix).'); return null; }
    const { data, error } = await sb.rpc('admin_save_invoice', { p: { id: form.id, customer_id: form.customer_id, customer_name: form.customer_name, customer_email: form.customer_email, customer_address: form.customer_address, vehicle: form.vehicle, notes: form.notes,
      items: form.lines.map((l, i) => ({ description: l.description, qty: parsed[i]!.qty, unit_cents: parsed[i]!.unit })) } });
    if (error) { setMsg(errText(error)); return null; }
    return data as string;
  }
  async function saveDraft() { const id = await save(); if (id) { setMsg('Brouillon enregistré.'); setForm(null); await load(); } }
  async function issue() {
    if (!window.confirm('Approuver et émettre cette facture ? Un numéro lui sera attribué, elle ne pourra plus être modifiée et elle apparaîtra dans l’espace du client.')) return;
    const id = await save(); if (!id) return;
    const { data, error } = await sb.rpc('admin_issue_invoice', { p_id: id, p_on: null });
    if (error) { setMsg(`${errText(error)} (le brouillon a été enregistré)`); await load(); return; }
    setMsg(`Facture ${(data as { number: string }).number} émise.`); setForm(null); await load();
  }
  async function pdfOf(i: InvoiceRecord) {
    const logoPng = await loadLogoPng(typeof logo === 'string' ? logo : logo.src).catch(() => undefined);
    return buildInvoicePdf(i, logoPng);
  }
  async function dl(i: InvoiceRecord) { const doc = await pdfOf(i); download(invoiceFileName(i), doc.output('blob')); }
  async function mail(i: InvoiceRecord) {
    if (!i.customer_email) { setMsg('Cette facture n’a pas de courriel client.'); return; }
    if (!window.confirm(`Envoyer la facture ${i.number} à ${i.customer_email} ?`)) return;
    const doc = await pdfOf(i);
    const b64 = doc.output('datauristring').split(',')[1] ?? '';
    const { data: s } = await sb.auth.getSession();
    const r = await fetch(`${SUPABASE_URL}/functions/v1/invoice-email`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${s.session?.access_token ?? ''}`, apikey: SUPABASE_KEY }, body: JSON.stringify({ invoice_id: i.id, pdf_base64: b64 }) }).catch(() => null);
    setMsg(r?.ok ? `Facture envoyée à ${i.customer_email}.` : 'Échec de l’envoi (fonction invoice-email non déployée ou courriel non configuré).');
  }
  async function recordPay(e: React.FormEvent) {
    e.preventDefault(); if (!payFor) return;
    const amount = parseCents(pay.amount);
    if (!amount || amount <= 0) { setMsg('Montant invalide.'); return; }
    const { error } = await sb.rpc('admin_record_payment', { p_id: payFor.id, p_amount: amount, p_method: pay.method, p_on: pay.on, p_note: pay.note });
    setMsg(error ? errText(error) : 'Paiement enregistré.');
    if (!error) { setPayFor(null); await load(); }
  }
  async function voidIt(i: InvoiceRecord) {
    if (!window.confirm(i.status === 'draft' ? 'Supprimer ce brouillon ?' : `Annuler la facture ${i.number} ? Le numéro est conservé (trace comptable).`)) return;
    const { error } = await sb.rpc('admin_void_invoice', { p_id: i.id });
    setMsg(error ? errText(error) : 'Fait.'); await load();
  }
  const setLine = (n: number, k: keyof Line, v: string) => setForm((f) => f && { ...f, lines: f.lines.map((l, i) => (i === n ? { ...l, [k]: v } : l)) });

  if (form) {
    return (
      <form onSubmit={(e) => { e.preventDefault(); void saveDraft(); }} style={{ display: 'grid', gap: '0.75rem', maxWidth: '52rem' }}>
        <h2 style={{ fontSize: 'var(--fs-2)' }}>{form.id ? 'Modifier le brouillon' : 'Nouvelle facture'}</h2>
        {!settings?.legal_name && <p className="notice">Le nom légal du fournisseur n’est pas configuré: vous pouvez préparer un brouillon, mais l’émission est bloquée (onglet Réglages).</p>}
        <label className="f">Client existant (facultatif)
          <select value={form.customer_id ?? ''} onChange={(e) => { const c = custs.find((x) => x.id === e.target.value); setForm({ ...form, customer_id: c?.id ?? null, customer_name: c ? `${c.first_name} ${c.last_name}` : form.customer_name, customer_email: c?.email ?? form.customer_email }); }}>
            <option value="">— saisir manuellement —</option>
            {custs.map((c) => <option key={c.id} value={c.id}>{c.first_name} {c.last_name} ({c.email})</option>)}
          </select></label>
        <div className="two">
          <label className="f">Nom du client *<input value={form.customer_name} onChange={(e) => setForm({ ...form, customer_name: e.target.value })} required /></label>
          <label className="f">Courriel (espace client et envoi)<input type="email" value={form.customer_email} onChange={(e) => setForm({ ...form, customer_email: e.target.value })} /></label>
        </div>
        <div className="two">
          <label className="f">Adresse du service<input value={form.customer_address} onChange={(e) => setForm({ ...form, customer_address: e.target.value })} /></label>
          <label className="f">Véhicule (marque, modèle, année)<input value={form.vehicle} onChange={(e) => setForm({ ...form, vehicle: e.target.value })} /></label>
        </div>
        <fieldset style={{ display: 'grid', gap: '0.5rem', border: '1px solid var(--line)', padding: '0.75rem' }}>
          <legend>Services</legend>
          {form.lines.map((l, i) => (
            <div key={i} style={{ display: 'grid', gridTemplateColumns: 'minmax(8rem,1fr) 4.5rem 7rem auto', gap: '0.5rem', alignItems: 'end' }}>
              <label className="f">Description<input value={l.description} onChange={(e) => setLine(i, 'description', e.target.value)} placeholder="Changement de 4 roues" /></label>
              <label className="f">Qté<input inputMode="numeric" value={l.qty} onChange={(e) => setLine(i, 'qty', e.target.value)} /></label>
              <label className="f">Prix unit. ($)<input inputMode="decimal" value={l.unit} onChange={(e) => setLine(i, 'unit', e.target.value)} placeholder="-10,00 = rabais" /></label>
              <button type="button" className="btn line" style={{ minHeight: 44 }} aria-label={`Retirer la ligne ${i + 1}`} disabled={form.lines.length === 1} onClick={() => setForm({ ...form, lines: form.lines.filter((_, k) => k !== i) })}>×</button>
            </div>
          ))}
          <button type="button" className="btn line" style={{ justifySelf: 'start' }} onClick={() => setForm({ ...form, lines: [...form.lines, { description: '', qty: '1', unit: '' }] })}>+ Ajouter une ligne</button>
        </fieldset>
        <label className="f">Notes (visibles sur la facture)<input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></label>
        <div className="notice" aria-live="polite">
          Sous-total {$(totals.subtotal)} · TPS {reg ? $(totals.gst) : 'non perçue'} · TVQ {reg ? $(totals.qst) : 'non perçue'} · <b>Total {$(totals.total)}</b>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button className="btn line" type="submit">Enregistrer le brouillon</button>
          <button className="btn fill" type="button" onClick={() => void issue()} disabled={!valid || totals.total < 0}>Approuver et émettre</button>
          <button className="btn line" type="button" onClick={() => setForm(null)}>Annuler</button>
        </div>
        <p role="status" aria-live="polite">{msg}</p>
      </form>
    );
  }
  return (
    <div style={{ display: 'grid', gap: '1rem' }}>
      <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'end' }}>
        <h2 style={{ fontSize: 'var(--fs-2)', marginRight: 'auto' }}>Factures <small style={{ color: 'var(--muted)' }}>({list.length})</small></h2>
        <label className="f">Statut<select value={filter} onChange={(e) => setFilter(e.target.value)}><option value="all">Tous</option>{Object.entries(STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        <label className="f">Rechercher<input value={q} onChange={(e) => setQ(e.target.value)} placeholder="N°, client, véhicule" /></label>
        <button className="btn fill" onClick={() => setForm(blank())}>Nouvelle facture</button>
      </div>
      <p role="status" aria-live="polite">{msg}</p>
      {payFor && (
        <form onSubmit={recordPay} className="notice" style={{ display: 'grid', gap: '0.5rem', maxWidth: '36rem' }}>
          <b>Paiement — facture {payFor.number} (solde {$(payFor.total_cents - payFor.paid_cents)})</b>
          <div className="two">
            <label className="f">Montant ($)<input inputMode="decimal" value={pay.amount} onChange={(e) => setPay({ ...pay, amount: e.target.value })} required /></label>
            <label className="f">Date<input type="date" value={pay.on} onChange={(e) => setPay({ ...pay, on: e.target.value })} required /></label>
          </div>
          <div className="two">
            <label className="f">Mode<select value={pay.method} onChange={(e) => setPay({ ...pay, method: e.target.value })}>{Object.entries(METHOD_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
            <label className="f">Note<input value={pay.note} onChange={(e) => setPay({ ...pay, note: e.target.value })} /></label>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem' }}><button className="btn fill" type="submit">Enregistrer le paiement</button><button className="btn line" type="button" onClick={() => setPayFor(null)}>Annuler</button></div>
        </form>
      )}
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
          <thead><tr>{['N°', 'Date', 'Client', 'Statut', 'Total', 'Solde', 'Actions'].map((h) => <th key={h} style={th}>{h}</th>)}</tr></thead>
          <tbody>
            {shown.map((i) => (
              <tr key={i.id}>
                <td style={td}><b>{i.number ?? '—'}</b></td><td style={td}>{i.issued_on ?? i.created_at.slice(0, 10)}</td>
                <td style={td}>{i.customer_name}<br /><small>{i.customer_email ?? ''}</small></td>
                <td style={td}>{STATUS_LABEL[i.status]}</td><td style={td}>{$(i.total_cents)}</td>
                <td style={td}>{i.status === 'void' || i.status === 'draft' ? '—' : $(i.total_cents - i.paid_cents)}</td>
                <td style={td}>
                  <span style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                    {i.status === 'draft' && <button className="btn line" style={{ minHeight: 44 }} onClick={() => edit(i)}>Modifier</button>}
                    <button className="btn line" style={{ minHeight: 44 }} onClick={() => void dl(i)}>PDF</button>
                    {i.status === 'issued' && <button className="btn line" style={{ minHeight: 44 }} onClick={() => { setPayFor(i); setPay({ ...pay, amount: centsToInput(i.total_cents - i.paid_cents) }); }}>Paiement</button>}
                    {(i.status === 'issued' || i.status === 'paid') && <button className="btn line" style={{ minHeight: 44 }} onClick={() => void mail(i)}>Courriel</button>}
                    {(i.status === 'draft' || (i.status === 'issued' && i.paid_cents === 0)) && <button className="btn line" style={{ minHeight: 44 }} onClick={() => void voidIt(i)}>{i.status === 'draft' ? 'Supprimer' : 'Annuler'}</button>}
                  </span>
                </td>
              </tr>
            ))}
            {!shown.length && <tr><td style={td} colSpan={7}>Aucune facture.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
