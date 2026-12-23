'use client';

import type { SupabaseClient } from '@supabase/supabase-js';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { toCsv, toMatrix, HEADERS, type AdminRow } from '@/lib/admin/export';
import type { IssuerSettings } from '@/lib/invoicing/types';
import { FinancePanel } from './FinancePanel';
import { InvoicesPanel } from './InvoicesPanel';
import { SettingsPanel } from './SettingsPanel';

const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
const KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '';

type Raw = {
  id: string; first_name: string; last_name: string; email: string; phone: string | null; postal_code: string; created_at: string;
  email_verified_at: string | null; marketing_consent: boolean; consent_at: string | null; unsubscribed_at: string | null; referral_code: string | null;
  coupons: { code: string; status: string; redeemed_at: string | null }[] | { code: string; status: string; redeemed_at: string | null } | null;
  service_history: { performed_on: string; description: string }[];
};
type Row = AdminRow & { id: string; history: { performed_on: string; description: string }[] };

function flatten(r: Raw): Row {
  const k = Array.isArray(r.coupons) ? r.coupons[0] : r.coupons;
  const hist = [...r.service_history].sort((a, b) => b.performed_on.localeCompare(a.performed_on));
  return {
    id: r.id, created_at: r.created_at, first_name: r.first_name, last_name: r.last_name, email: r.email, phone: r.phone, postal_code: r.postal_code,
    email_verified_at: r.email_verified_at, marketing_consent: r.marketing_consent, consent_at: r.consent_at, unsubscribed_at: r.unsubscribed_at,
    referral_code: r.referral_code, coupon_code: k?.code ?? null, coupon_status: k?.status ?? null, coupon_redeemed_at: k?.redeemed_at ?? null,
    services: hist.length, last_service: hist[0]?.performed_on ?? null, history: hist,
  };
}

function download(name: string, blob: Blob) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/** Panneau interne (français): clients, codes promo, consentements, historique, export CSV/Excel. Données protégées par RLS + Supabase Auth. */
export function AdminClient() {
  const [sb, setSb] = useState<SupabaseClient | null>(null);
  const [session, setSession] = useState<boolean | null>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [msg, setMsg] = useState('');
  const [q, setQ] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  const [tab, setTab] = useState<'clients' | 'invoices' | 'finance' | 'settings'>('clients');
  const [issuer, setIssuer] = useState<IssuerSettings | null>(null);

  useEffect(() => {
    if (!URL_ || !KEY) return;
    let unsub: (() => void) | undefined;
    (async () => {
      const { createClient } = await import('@supabase/supabase-js');
      const c = createClient(URL_, KEY, { auth: { persistSession: true, autoRefreshToken: true } });
      setSb(c);
      const { data } = await c.auth.getSession();
      setSession(!!data.session);
      unsub = c.auth.onAuthStateChange((_e, s) => setSession(!!s)).data.subscription.unsubscribe;
    })();
    return () => unsub?.();
  }, []);

  const load = useCallback(async () => {
    if (!sb) return;
    setMsg('Chargement…');
    const { data, error } = await sb.from('customers')
      .select('id, first_name, last_name, email, phone, postal_code, created_at, email_verified_at, marketing_consent, consent_at, unsubscribed_at, referral_code, coupons(code, status, redeemed_at), service_history(performed_on, description)')
      .order('created_at', { ascending: false }).limit(5000);
    if (error) { setMsg('Accès refusé ou erreur (compte non administrateur ?).'); setRows([]); return; }
    setRows((data as unknown as Raw[]).map(flatten)); setMsg('');
  }, [sb]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- carga inicial dos clientes após login
  useEffect(() => { if (session) void load(); }, [session, load]);
  useEffect(() => { if (session && sb) void sb.from('invoice_settings').select('*').maybeSingle().then(({ data }) => { if (data) setIssuer(data as IssuerSettings); }); }, [session, sb]);

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return s ? rows.filter((r) => [r.first_name, r.last_name, r.email, r.postal_code, r.coupon_code, r.phone].some((v) => (v ?? '').toLowerCase().includes(s))) : rows;
  }, [rows, q]);

  async function login(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const { error } = await sb!.auth.signInWithPassword({ email: String(f.get('email')), password: String(f.get('password')) });
    setMsg(error ? 'Identifiants invalides.' : '');
  }
  async function redeem(code: string) {
    if (!window.confirm(`Marquer le code ${code} comme utilisé ? Cette action est définitive.`)) return;
    const { data, error } = await sb!.rpc('admin_redeem_coupon', { p_code: code });
    setMsg(error ? 'Erreur.' : (data as { status: string }).status === 'ok' ? `Code ${code} marqué comme utilisé.` : 'Code déjà utilisé ou indisponible.');
    await load();
  }
  async function addService(id: string) {
    const description = window.prompt('Description du service (ex.: Changement de 4 pneus)'); if (!description) return;
    const total = window.prompt('Montant total en $ (facultatif)') ?? '';
    const cents = total.trim() ? Math.round(parseFloat(total.replace(',', '.')) * 100) : null;
    const { error } = await sb!.rpc('admin_add_service', { p_customer: id, p_on: new Date().toISOString().slice(0, 10), p_desc: description, p_total_cents: Number.isFinite(cents) ? cents : null });
    setMsg(error ? 'Erreur.' : 'Service ajouté.'); await load();
  }
  async function remove(id: string, email: string) {
    if (!window.confirm(`Supprimer définitivement ${email} (client, code et historique) ? Droit à l’effacement — action irréversible.`)) return;
    const { error } = await sb!.rpc('admin_delete_customer', { p_customer: id });
    setMsg(error ? 'Erreur.' : 'Client supprimé.'); await load();
  }
  const stamp = () => new Date().toISOString().slice(0, 10);
  const exportCsv = () => download(`clients-pneu-privilege-${stamp()}.csv`, new Blob([toCsv(shown)], { type: 'text/csv;charset=utf-8' }));
  const exportXlsx = async () => {
    const { default: writeExcelFile } = await import('write-excel-file/browser');
    const head = HEADERS.map((h) => ({ value: h, fontWeight: 'bold' as const }));
    const body = toMatrix(shown).map((r) => r.map((v) => ({ value: v })));
    await writeExcelFile([head, ...body]).toFile(`clients-pneu-privilege-${stamp()}.xlsx`);
  };

  if (!URL_ || !KEY) return <p className="notice">Panneau non configuré (variables NEXT_PUBLIC_SUPABASE_URL et NEXT_PUBLIC_SUPABASE_ANON_KEY absentes).</p>;
  if (session === null || !sb) return <p>Chargement…</p>;
  if (!session) {
    return (
      <form onSubmit={login} className="notice" style={{ display: 'grid', gap: '0.75rem', maxWidth: '24rem' }}>
        <h1 style={{ fontSize: 'var(--fs-3)' }}>Panneau Pneu Privilège</h1>
        <label className="f">Courriel<input name="email" type="email" autoComplete="username" required /></label>
        <label className="f">Mot de passe<input name="password" type="password" autoComplete="current-password" required /></label>
        <button className="btn fill" type="submit">Se connecter</button>
        <p role="status">{msg}</p>
      </form>
    );
  }
  const consentN = rows.filter((r) => r.marketing_consent).length;
  const tabs = [['clients', 'Clients'], ['invoices', 'Factures'], ['finance', 'Finances'], ['settings', 'Réglages']] as const;
  return (
    <div>
      <nav aria-label="Sections du panneau" style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1.25rem' }}>
        {tabs.map(([k, label]) => <button key={k} className={tab === k ? 'btn fill' : 'btn line'} aria-pressed={tab === k} onClick={() => setTab(k)}>{label}</button>)}
      </nav>
      {tab === 'invoices' && <InvoicesPanel sb={sb} settings={issuer} />}
      {tab === 'finance' && <FinancePanel sb={sb} />}
      {tab === 'settings' && <SettingsPanel sb={sb} onChange={setIssuer} />}
      {tab === 'clients' && (<>
      <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'end', marginBottom: '1rem' }}>
        <h1 style={{ fontSize: 'var(--fs-3)', marginRight: 'auto' }}>Clients <small style={{ color: 'var(--muted)' }}>({rows.length} · consentement commercial : {consentN})</small></h1>
        <label className="f" style={{ minWidth: '14rem' }}>Rechercher<input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nom, courriel, code postal, code promo" /></label>
        <button className="btn line" onClick={exportCsv} disabled={!shown.length}>Exporter CSV</button>
        <button className="btn line" onClick={() => void exportXlsx()} disabled={!shown.length}>Exporter Excel</button>
        <button className="btn line" onClick={() => void sb.auth.signOut()}>Quitter</button>
      </div>
      <p role="status" aria-live="polite">{msg}</p>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
          <thead><tr>{['Inscription', 'Client', 'Contact', 'Code postal', 'Courriel confirmé', 'Consent. comm.', 'Code promo', 'Services', ''].map((h) => <th key={h} style={{ textAlign: 'left', padding: '0.5rem', borderBottom: '1px solid var(--line-strong)' }}>{h}</th>)}</tr></thead>
          <tbody>
            {shown.map((r) => (
              <FragmentRow key={r.id} r={r} open={open === r.id} onToggle={() => setOpen(open === r.id ? null : r.id)} onRedeem={redeem} onAdd={addService} onDelete={remove} />
            ))}
          </tbody>
        </table>
      </div>
      </>)}
    </div>
  );
}

function FragmentRow({ r, open, onToggle, onRedeem, onAdd, onDelete }: { r: Row; open: boolean; onToggle: () => void; onRedeem: (c: string) => void; onAdd: (id: string) => void; onDelete: (id: string, e: string) => void }) {
  const td = { padding: '0.5rem', borderBottom: '1px solid var(--line)', verticalAlign: 'top' as const };
  return (
    <>
      <tr>
        <td style={td}>{r.created_at.slice(0, 10)}</td>
        <td style={td}><b>{r.first_name} {r.last_name}</b></td>
        <td style={td}>{r.email}<br />{r.phone ?? ''}</td>
        <td style={td}>{r.postal_code}</td>
        <td style={td}>{r.email_verified_at ? 'oui' : 'non'}</td>
        <td style={td}>{r.marketing_consent ? `oui (${(r.consent_at ?? '').slice(0, 10)})` : r.unsubscribed_at ? 'désabonné' : 'non'}</td>
        <td style={td}>{r.coupon_code ? <>{r.coupon_code}<br /><small>{r.coupon_status === 'issued' ? 'disponible' : r.coupon_status === 'redeemed' ? `utilisé le ${(r.coupon_redeemed_at ?? '').slice(0, 10)}` : r.coupon_status}</small></> : '—'}</td>
        <td style={td}>{r.services}</td>
        <td style={td}><button className="btn line" style={{ minHeight: 44 }} onClick={onToggle} aria-expanded={open}>Détails</button></td>
      </tr>
      {open && (
        <tr><td colSpan={9} style={{ ...td, background: 'var(--ink)' }}>
          <p>Code de recommandation : <b>{r.referral_code ?? '—'}</b></p>
          <ul>{r.history.length ? r.history.map((h, i) => <li key={i}>{h.performed_on} — {h.description}</li>) : <li>Aucun service enregistré.</li>}</ul>
          <p style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            {r.coupon_code && r.coupon_status === 'issued' && <button className="btn fill" onClick={() => onRedeem(r.coupon_code!)}>Marquer le code comme utilisé</button>}
            <button className="btn line" onClick={() => onAdd(r.id)}>Ajouter un service</button>
            <button className="btn line" onClick={() => onDelete(r.id, r.email)}>Supprimer (effacement)</button>
          </p>
        </td></tr>
      )}
    </>
  );
}
