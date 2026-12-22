// Edge Function publique `promo` (Supabase). Déployer avec: supabase functions deploy promo --no-verify-jwt
// Actions (POST JSON { action, ... }): signup | verify | validate | unsubscribe.
// Les cupons sont créés et validés ICI (service_role + fonctions SQL), jamais seulement dans le navigateur.
import { createClient } from 'jsr:@supabase/supabase-js@2';
import { PRIVACY_VERSION, CONSENT_TEXT_VERSION, validateSignup } from '../_shared/normalize.ts';
import { hmacHex, isToken, newToken, safeEqual, sha256Hex } from '../_shared/token.ts';
import { couponEmail, verificationEmail, type Lang, type Sender } from '../_shared/emails.ts';

const env = (k: string) => Deno.env.get(k) ?? '';
const SITE_URL = env('SITE_URL').replace(/\/$/, '');        // ex.: https://luizfsak-cmd.github.io/pneu-privilege-site
const ALLOWED_ORIGIN = env('ALLOWED_ORIGIN');               // ex.: https://luizfsak-cmd.github.io
const sender: Sender = { businessName: env('BUSINESS_NAME'), address: env('BUSINESS_ADDRESS'), contactEmail: env('BUSINESS_EMAIL') };
const db = createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), { auth: { persistSession: false } });

const cors = (origin: string | null) => ({
  'Access-Control-Allow-Origin': origin && origin === ALLOWED_ORIGIN ? origin : 'null',
  'Access-Control-Allow-Headers': 'content-type, authorization, apikey',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  Vary: 'Origin',
});
const json = (body: unknown, status: number, origin: string | null) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...cors(origin) } });

async function sendMail(to: string, m: { subject: string; html: string }) {
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env('RESEND_API_KEY')}`, 'content-type': 'application/json' },
    body: JSON.stringify({ from: env('MAIL_FROM'), to: [to], subject: m.subject, html: m.html }),
  });
  if (!r.ok) throw new Error(`mail_${r.status}`);
}

const LIMITS = { signup: [5, 3600], verify: [30, 3600], validate: [60, 3600], unsubscribe: [20, 3600] } as const;

Deno.serve(async (req) => {
  const origin = req.headers.get('origin');
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(origin) });
  if (req.method !== 'POST' || origin !== ALLOWED_ORIGIN) return json({ error: 'forbidden' }, 403, origin);

  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json({ error: 'bad_request' }, 400, origin); }
  const action = String(body.action ?? '') as keyof typeof LIMITS;
  if (!(action in LIMITS)) return json({ error: 'bad_request' }, 400, origin);

  const ip = (req.headers.get('x-forwarded-for') ?? '').split(',')[0]!.trim() || 'unknown';
  const key = await sha256Hex(`${env('IP_SALT')}:${ip}`);
  const [limit, win] = LIMITS[action];
  const { data: allowed } = await db.rpc('app_rate_limit', { p_key: key, p_action: action, p_limit: limit, p_window_seconds: win });
  if (allowed === false) return json({ error: 'rate_limited' }, 429, origin);

  try {
    if (action === 'signup') {
      const v = validateSignup(body);
      if ('bot' in v) return json({ status: 'sent' }, 200, origin);       // honeypot: resposta idêntica, nada é criado
      if ('errors' in v) return json({ error: 'invalid', fields: v.errors }, 422, origin);
      const c = v.ok;
      const token = newToken();
      const { data, error } = await db.rpc('app_signup', {
        p_first: c.firstName, p_last: c.lastName, p_email: c.email, p_email_key: c.emailKey, p_phone: c.phone, p_phone_key: c.phoneKey,
        p_postal: c.postalCode, p_locale: c.locale, p_marketing: c.marketingConsent, p_consent_version: CONSENT_TEXT_VERSION,
        p_privacy_version: PRIVACY_VERSION, p_referral_code: c.referralCode, p_token_hash: await sha256Hex(token),
      });
      if (error) throw error;
      // « exists »: resposta idêntica (não revela se o e-mail já está cadastrado) e nenhum novo cupom.
      if (data.status === 'created' || data.status === 'resent') {
        const lang = (data.locale as Lang) ?? 'fr';
        await sendMail(data.email, verificationEmail(lang, sender, data.first_name, `${SITE_URL}/${lang}/verifier/?token=${token}`));
      }
      return json({ status: 'sent' }, 200, origin);
    }

    if (action === 'verify') {
      if (!isToken(body.token)) return json({ status: 'invalid' }, 200, origin);
      const { data, error } = await db.rpc('app_verify', { p_token_hash: await sha256Hex(body.token) });
      if (error) throw error;
      if (data.status !== 'ok') return json({ status: data.status }, 200, origin);
      const lang = (data.locale as Lang) ?? 'fr';
      if (data.first_time) {                                  // e-mail do cupom enviado uma única vez
        const t = await hmacHex(env('UNSUB_SECRET'), data.customer_id);
        await sendMail(data.email, couponEmail(lang, sender, {
          firstName: data.first_name, code: data.code, pct: data.pct, referralCode: data.referral_code,
          calcLink: `${SITE_URL}/${lang}/calculateur/?coupon=${encodeURIComponent(data.code)}`,
          unsubLink: `${SITE_URL}/${lang}/desabonnement/?c=${data.customer_id}&t=${t}`,
        }));
      }
      return json({ status: 'ok', code: data.code, pct: data.pct, couponStatus: data.coupon_status, referralCode: data.referral_code }, 200, origin);
    }

    if (action === 'validate') {
      const code = String(body.code ?? '').slice(0, 40);
      const { data, error } = await db.rpc('app_validate_coupon', { p_code: code });
      if (error) throw error;
      return json(data.valid ? { valid: true, kind: data.kind, pct: data.pct, code: data.code } : { valid: false }, 200, origin);
    }

    if (action === 'unsubscribe') {
      const id = String(body.customer ?? ''); const t = String(body.token ?? '');
      if (!/^[0-9a-f-]{36}$/.test(id) || !safeEqual(await hmacHex(env('UNSUB_SECRET'), id), t)) return json({ status: 'invalid' }, 200, origin);
      const { data, error } = await db.rpc('app_unsubscribe', { p_customer: id });
      if (error) throw error;
      return json({ status: data.status }, 200, origin);
    }
  } catch (e) {
    console.error(action, (e as Error).message);               // sem dados pessoais nos logs
    return json({ error: 'server_error' }, 500, origin);
  }
  return json({ error: 'bad_request' }, 400, origin);
});
