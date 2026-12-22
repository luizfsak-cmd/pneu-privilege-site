import { describe, expect, it } from 'vitest';
import { emailKey, normalizePostal, phoneKey, validateSignup } from '../../backend/supabase/functions/_shared/normalize';
import { hmacHex, isToken, newToken, safeEqual, sha256Hex } from '../../backend/supabase/functions/_shared/token';
import { couponEmail, verificationEmail } from '../../backend/supabase/functions/_shared/emails';

const base = { firstName: 'Marie', lastName: 'Tremblay', email: 'marie@example.com', postalCode: 'h1a1a1', privacyAccepted: true };
const sender = { businessName: 'Pneu Privilège', address: 'Montréal, QC', contactEmail: 'contact@example.com' };

describe('chaves anti-duplicidade', () => {
  it('e-mail: minúsculas, sem +tag, gmail sem pontos', () => {
    expect(emailKey(' Marie+promo@Example.com ')).toBe('marie@example.com');
    expect(emailKey('J.o.h.n+x@Gmail.com')).toBe('john@gmail.com');
    expect(emailKey('john@googlemail.com')).toBe('john@gmail.com');
    expect(emailKey('a.b@outlook.com')).toBe('a.b@outlook.com');
  });
  it('telefone: 10 últimos dígitos', () => {
    expect(phoneKey('+1 (514) 555-0123')).toBe('5145550123');
    expect(phoneKey('')).toBeNull();
  });
  it('código postal canadense', () => {
    expect(normalizePostal('h1a-1a1')).toBe('H1A 1A1');
    expect(normalizePostal('D1A 1A1')).toBeNull();      // D não existe
    expect(normalizePostal('12345')).toBeNull();
  });
});

describe('validateSignup', () => {
  it('aceita cadastro válido; consentimento comercial é separado e facultativo', () => {
    const r = validateSignup(base) as { ok: { postalCode: string; marketingConsent: boolean; phone: string | null; locale: string } };
    expect(r.ok).toMatchObject({ postalCode: 'H1A 1A1', marketingConsent: false, phone: null, locale: 'fr' });
    expect((validateSignup({ ...base, marketingConsent: true, locale: 'en' }) as typeof r).ok).toMatchObject({ marketingConsent: true, locale: 'en' });
  });
  it('exige aceite da política de privacidade e campos obrigatórios', () => {
    expect(validateSignup({ ...base, privacyAccepted: false })).toEqual({ errors: ['privacy'] });
    expect(validateSignup({ ...base, marketingConsent: true, privacyAccepted: undefined })).toEqual({ errors: ['privacy'] });
    expect(validateSignup({ ...base, firstName: ' ', email: 'x', postalCode: 'zz' })).toEqual({ errors: ['firstName', 'email', 'postalCode'] });
    expect(validateSignup({ ...base, phone: '123' })).toEqual({ errors: ['phone'] });
  });
  it('honeypot preenchido = bot (resposta silenciosa)', () => expect(validateSignup({ ...base, website: 'http://spam' })).toEqual({ bot: true }));
  it('código de indicação só no formato RF-XXXXXXXX', () => {
    expect((validateSignup({ ...base, referralCode: 'rf-ab12cd34' }) as { ok: { referralCode: string } }).ok.referralCode).toBe('RF-AB12CD34');
    expect((validateSignup({ ...base, referralCode: "x'; drop" }) as { ok: { referralCode: null } }).ok.referralCode).toBeNull();
  });
});

describe('tokens', () => {
  it('64 hex, únicos, hash estável, HMAC verificável em tempo constante', async () => {
    const a = newToken(); const b = newToken();
    expect(isToken(a)).toBe(true); expect(a).not.toBe(b); expect(isToken('abc')).toBe(false);
    expect(await sha256Hex('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
    const h = await hmacHex('segredo', 'id-1');
    expect(safeEqual(h, await hmacHex('segredo', 'id-1'))).toBe(true);
    expect(safeEqual(h, await hmacHex('outro', 'id-1'))).toBe(false);
  });
});

describe('e-mails', () => {
  it('escapam HTML, identificam o remetente e só incluem cancelamento quando há consentimento', () => {
    const v = verificationEmail('fr', sender, '<script>x</script>', 'https://s/fr/verifier/?token=a');
    expect(v.html).not.toContain('<script>'); expect(v.html).toContain('Pneu Privilège'); expect(v.html).toContain('Expéditeur');
    const c1 = couponEmail('en', sender, { firstName: 'A', code: 'PP-1', pct: 10, calcLink: 'https://s/c', referralCode: 'RF-1', unsubLink: 'https://s/u' });
    expect(c1.html).toContain('Unsubscribe'); expect(c1.html).toContain('RF-1'); expect(c1.subject).toContain('promo code');
    const c2 = couponEmail('fr', sender, { firstName: 'A', code: 'PP-1', pct: 10, calcLink: 'https://s/c', referralCode: null, unsubLink: null });
    expect(c2.html).not.toContain('désabonner');
  });
});
