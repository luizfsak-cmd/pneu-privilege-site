// Edge Function `invoice-email` (Supabase). Déployer avec: supabase functions deploy invoice-email   (JWT vérifié par la plateforme ET revalidé ici)
// POST { invoice_id, pdf_base64 } — réservé aux administrateurs (table admin_users). Envoie la facture émise au client avec le PDF en pièce jointe.
import { createClient } from 'jsr:@supabase/supabase-js@2';
import { asLang, invoiceEmail, type Sender } from '../_shared/emails.ts';

const env = (k: string) => Deno.env.get(k) ?? '';
const ALLOWED_ORIGIN = env('ALLOWED_ORIGIN');
const SITE_URL = env('SITE_URL').replace(/\/$/, '');
const sender: Sender = { businessName: env('BUSINESS_NAME'), address: env('BUSINESS_ADDRESS'), contactEmail: env('BUSINESS_EMAIL') };
const db = createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), { auth: { persistSession: false } });
const MAX_PDF_B64 = 2_000_000;   // ~1,5 Mo

const cors = (origin: string | null) => ({
  'Access-Control-Allow-Origin': origin && origin === ALLOWED_ORIGIN ? origin : 'null',
  'Access-Control-Allow-Headers': 'content-type, authorization, apikey',
  'Access-Control-Allow-Methods': 'POST, OPTIONS', Vary: 'Origin',
});
const json = (b: unknown, status: number, origin: string | null) =>
  new Response(JSON.stringify(b), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...cors(origin) } });
const money = (c: number) => (c / 100).toLocaleString('fr-CA', { style: 'currency', currency: 'CAD' });

Deno.serve(async (req) => {
  const origin = req.headers.get('origin');
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(origin) });
  if (req.method !== 'POST' || origin !== ALLOWED_ORIGIN) return json({ error: 'forbidden' }, 403, origin);

  const token = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
  const { data: u } = await db.auth.getUser(token);
  if (!u.user) return json({ error: 'unauthorized' }, 401, origin);
  const { data: adm } = await db.from('admin_users').select('user_id').eq('user_id', u.user.id).maybeSingle();
  if (!adm) return json({ error: 'forbidden' }, 403, origin);

  let body: { invoice_id?: unknown; pdf_base64?: unknown };
  try { body = await req.json(); } catch { return json({ error: 'bad_request' }, 400, origin); }
  const id = String(body.invoice_id ?? ''); const pdf = String(body.pdf_base64 ?? '');
  if (!/^[0-9a-f-]{36}$/i.test(id) || !/^[A-Za-z0-9+/=]+$/.test(pdf) || pdf.length > MAX_PDF_B64) return json({ error: 'bad_request' }, 400, origin);

  const { data: inv } = await db.from('invoices').select('number, status, customer_name, customer_email, total_cents').eq('id', id).maybeSingle();
  if (!inv || !inv.customer_email || !['issued', 'paid'].includes(inv.status)) return json({ error: 'not_sendable' }, 422, origin);
  const { data: c } = await db.from('customers').select('locale').eq('email', inv.customer_email).maybeSingle();
  const lang = asLang(c?.locale);

  const mail = invoiceEmail(lang, sender, { name: inv.customer_name, number: inv.number, total: money(inv.total_cents), spaceLink: `${SITE_URL}/${lang}/espace/` });
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST', headers: { Authorization: `Bearer ${env('RESEND_API_KEY')}`, 'content-type': 'application/json' },
    body: JSON.stringify({ from: env('MAIL_FROM'), to: [inv.customer_email], subject: mail.subject, html: mail.html, attachments: [{ filename: `facture-${inv.number}.pdf`, content: pdf }] }),
  });
  return r.ok ? json({ status: 'sent' }, 200, origin) : json({ error: 'mail_failed' }, 502, origin);
});
