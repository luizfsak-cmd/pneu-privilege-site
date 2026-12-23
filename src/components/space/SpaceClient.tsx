'use client';
import type { SupabaseClient } from '@supabase/supabase-js';
import { useCallback, useEffect, useState } from 'react';
import logo from '@/assets/logo.webp';
import { money } from '@/lib/calculator/format';
import { buildInvoicePdf, invoiceFileName, loadLogoPng } from '@/lib/invoicing/pdf';
import type { InvoiceRecord } from '@/lib/invoicing/types';
import { localizedPath } from '@/lib/i18n/paths';
import type { Locale } from '@/types';

const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
const KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '';
const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? '';

/** Espaço do cliente: link mágico (sem senha) → faturas aprovadas (RLS por e-mail verificado) → PDF gerado no navegador. */
export function SpaceClient({ locale, ui }: { locale: Locale; ui: Record<string, string> }) {
  const [sb, setSb] = useState<SupabaseClient | null>(null);
  const [email, setEmail] = useState<string | null | undefined>(undefined);   // undefined = carregando
  const [list, setList] = useState<InvoiceRecord[]>([]);
  const [input, setInput] = useState('');
  const [msg, setMsg] = useState('');
  const configured = !!URL_ && !!KEY;

  useEffect(() => {
    if (!configured) return;
    let unsub: (() => void) | undefined;
    (async () => {
      const { createClient } = await import('@supabase/supabase-js');
      const c = createClient(URL_, KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
      setSb(c);
      const { data } = await c.auth.getSession();
      setEmail(data.session?.user.email ?? null);
      unsub = c.auth.onAuthStateChange((_e, s) => setEmail(s?.user.email ?? null)).data.subscription.unsubscribe;
    })();
    return () => unsub?.();
  }, [configured]);

  const load = useCallback(async () => {
    if (!sb) return;
    const { data } = await sb.from('invoices').select('*, invoice_items(description, qty, unit_cents, line_cents, position), payments(amount_cents, method, paid_on, note)').in('status', ['issued', 'paid']).order('issued_on', { ascending: false });
    setList((data as InvoiceRecord[] | null) ?? []);
  }, [sb]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- carga após login
  useEffect(() => { if (email) void load(); }, [email, load]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!sb) return;
    const redirect = `${window.location.origin}${BASE}${localizedPath(locale, '/espace')}`;
    const { error } = await sb.auth.signInWithOtp({ email: input.trim(), options: { emailRedirectTo: redirect, shouldCreateUser: true } });
    setMsg(error && error.status !== 400 && error.status !== 422 ? ui['space.error']! : ui['space.sent']!);   // resposta igual para qualquer e-mail (sem enumeração)
  }
  async function pdf(i: InvoiceRecord) {
    const l = await loadLogoPng(typeof logo === 'string' ? logo : logo.src).catch(() => undefined);
    const a = document.createElement('a'); a.href = URL.createObjectURL(buildInvoicePdf(i, l).output('blob')); a.download = invoiceFileName(i); a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  if (!configured) return <p className="notice" role="status">{ui['space.unavailable']}</p>;
  if (email === undefined) return <p role="status">{ui['space.loading']}</p>;
  if (!email) {
    return (
      <form onSubmit={send} style={{ display: 'grid', gap: '0.75rem', maxWidth: '26rem' }}>
        <label className="f">{ui['space.email']}<input type="email" required autoComplete="email" value={input} onChange={(e) => setInput(e.target.value)} /></label>
        <button className="btn fill" type="submit">{ui['space.send']}</button>
        <p role="status" aria-live="polite">{msg}</p>
      </form>
    );
  }
  const label = (i: InvoiceRecord) => (i.status === 'void' ? ui['space.void'] : i.status === 'paid' ? ui['space.paid'] : ui['space.due']);
  return (
    <div style={{ display: 'grid', gap: '1rem' }}>
      <p style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
        <span>{ui['space.hello']} <b>{email}</b></span>
        <button className="btn line" onClick={() => void sb?.auth.signOut()}>{ui['space.out']}</button>
      </p>
      <h2 style={{ fontSize: 'var(--fs-2)' }}>{ui['space.invoices']}</h2>
      {!list.length ? <p className="notice">{ui['space.none']}</p> : (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead><tr>{['number', 'date', 'total', 'balance', 'status'].map((k) => <th key={k} style={{ textAlign: 'left', padding: '0.5rem', borderBottom: '1px solid var(--line-strong)' }}>{ui[`space.${k}`]}</th>)}<th /></tr></thead>
            <tbody>
              {list.map((i) => (
                <tr key={i.id}>
                  {[i.number, i.issued_on, money(i.total_cents, 'fr'), i.status === 'void' ? '—' : money(i.total_cents - i.paid_cents, 'fr'), label(i)].map((v, k) => <td key={k} style={{ padding: '0.5rem', borderBottom: '1px solid var(--line)' }}>{v}</td>)}
                  <td style={{ padding: '0.5rem', borderBottom: '1px solid var(--line)' }}><button className="btn line" style={{ minHeight: 44 }} onClick={() => void pdf(i)}>{ui['space.pdf']}</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="fineprint">{ui['space.frOnly']}</p>
    </div>
  );
}
