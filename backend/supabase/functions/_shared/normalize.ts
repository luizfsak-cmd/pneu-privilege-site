/** Funções puras (sem Deno/Node específicos) para normalizar e validar o cadastro. */

export const PRIVACY_VERSION = '2026-12-22';
export const CONSENT_TEXT_VERSION = '2026-12-22-casl-v1';

/** Chave anti-duplicidade: minúsculas, sem +tag; no Gmail/Googlemail também sem pontos. */
export function emailKey(raw: string): string {
  const e = raw.trim().toLowerCase();
  const at = e.lastIndexOf('@');
  if (at < 1) return e;
  let local = e.slice(0, at);
  let domain = e.slice(at + 1);
  local = local.split('+')[0] ?? local;
  if (domain === 'googlemail.com') domain = 'gmail.com';
  if (domain === 'gmail.com') local = local.replace(/\./g, '');
  return `${local}@${domain}`;
}

export function phoneKey(raw: string | undefined | null): string | null {
  const d = (raw ?? '').replace(/\D/g, '');
  if (!d) return null;
  return d.length > 10 ? d.slice(-10) : d;
}

/** Código postal canadien -> « A1A 1A1 » ou null. */
export function normalizePostal(raw: string): string | null {
  const s = raw.toUpperCase().replace(/[\s-]/g, '');
  return /^[ABCEGHJ-NPRSTVXY][0-9][ABCEGHJ-NPRSTV-Z][0-9][ABCEGHJ-NPRSTV-Z][0-9]$/.test(s) ? `${s.slice(0, 3)} ${s.slice(3)}` : null;
}

export interface SignupInput {
  firstName?: unknown; lastName?: unknown; email?: unknown; phone?: unknown; postalCode?: unknown;
  marketingConsent?: unknown; privacyAccepted?: unknown; locale?: unknown; referralCode?: unknown; website?: unknown;
}
export interface SignupClean {
  firstName: string; lastName: string; email: string; emailKey: string; phone: string | null; phoneKey: string | null;
  postalCode: string; marketingConsent: boolean; locale: 'fr' | 'en' | 'pt' | 'es'; referralCode: string | null;
}
export type SignupError = 'firstName' | 'lastName' | 'email' | 'phone' | 'postalCode' | 'privacy';

const str = (v: unknown) => (typeof v === 'string' ? v.trim().replace(/\s+/g, ' ') : '');
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/;

/** Retorna { bot: true } para o honeypot (resposta silenciosa) ou { errors } / { ok }. */
export function validateSignup(i: SignupInput): { bot: true } | { errors: SignupError[] } | { ok: SignupClean } {
  if (str(i.website)) return { bot: true };
  const errors: SignupError[] = [];
  const firstName = str(i.firstName);
  const lastName = str(i.lastName);
  const email = str(i.email);
  const phoneRaw = str(i.phone);
  const postal = normalizePostal(str(i.postalCode));
  if (!firstName || firstName.length > 80) errors.push('firstName');
  if (!lastName || lastName.length > 80) errors.push('lastName');
  if (!EMAIL.test(email) || email.length > 254) errors.push('email');
  const pk = phoneKey(phoneRaw);
  if (phoneRaw && (!pk || pk.length < 10 || phoneRaw.length > 30)) errors.push('phone');
  if (!postal) errors.push('postalCode');
  if (i.privacyAccepted !== true) errors.push('privacy');
  if (errors.length) return { errors };
  const ref = str(i.referralCode).toUpperCase();
  return {
    ok: {
      firstName, lastName, email, emailKey: emailKey(email),
      phone: phoneRaw || null, phoneKey: phoneRaw ? pk : null,
      postalCode: postal!, marketingConsent: i.marketingConsent === true,
      locale: (['fr', 'en', 'pt', 'es'] as const).find((l) => l === i.locale) ?? 'fr',
      referralCode: /^RF-[A-Z0-9]{8}$/.test(ref) ? ref : null,
    },
  };
}
