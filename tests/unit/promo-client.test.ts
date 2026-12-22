import { describe, expect, it } from 'vitest';
import { DISMISS_DAYS, shouldShowPromo, type VisibilityInput } from '@/lib/promo/visibility';
import { isIssuedCodeFormat } from '@/lib/promo/api';
import { HEADERS, safeCell, toCsv, toMatrix, type AdminRow } from '@/lib/admin/export';

const DAY = 86_400_000;
const base: VisibilityInput = { apiConfigured: true, now: 10 * DAY, dismissedAt: null, registered: false, shownThisVisit: false, pathname: '/fr/' };

describe('regra de exibição do modal', () => {
  it('aparece para visitante novo', () => expect(shouldShowPromo(base)).toBe(true));
  it('não aparece sem backend configurado', () => expect(shouldShowPromo({ ...base, apiConfigured: false })).toBe(false));
  it('não repete na mesma visita', () => expect(shouldShowPromo({ ...base, shownThisVisit: true })).toBe(false));
  it('fechado: some por 7 dias e volta depois', () => {
    expect(shouldShowPromo({ ...base, dismissedAt: base.now - 6.9 * DAY })).toBe(false);
    expect(shouldShowPromo({ ...base, dismissedAt: base.now - DISMISS_DAYS * DAY })).toBe(true);
  });
  it('cliente já cadastrado não vê', () => expect(shouldShowPromo({ ...base, registered: true })).toBe(false));
  it('não aparece em verificação, desinscrição, privacidade e painel', () => {
    for (const p of ['/fr/verifier/', '/en/desabonnement/', '/fr/confidentialite/', '/admin/']) expect(shouldShowPromo({ ...base, pathname: p })).toBe(false);
    expect(shouldShowPromo({ ...base, pathname: '/en/tarifs/' })).toBe(true);
  });
});

describe('códigos individuais', () => {
  it('só PP-/RF- no formato emitido vão ao servidor', () => {
    expect(isIssuedCodeFormat('PP-1A2B3C4D5E')).toBe(true);
    expect(isIssuedCodeFormat('RF-1A2B3C4D')).toBe(true);
    expect(isIssuedCodeFormat('BIENVENUE10')).toBe(false);
    expect(isIssuedCodeFormat('PP-123')).toBe(false);
  });
});

describe('exportação', () => {
  const row: AdminRow = { created_at: '2026-12-22T10:00:00Z', first_name: '=HYPERLINK("x")', last_name: 'Tremblay, Jr', email: 'a@b.ca', phone: null, postal_code: 'H1A 1A1',
    email_verified_at: '2026-12-22T11:00:00Z', marketing_consent: true, consent_at: '2026-12-22T10:00:00Z', unsubscribed_at: null, referral_code: 'RF-1', coupon_code: 'PP-1',
    coupon_status: 'issued', coupon_redeemed_at: null, services: 2, last_service: '2026-12-30' };
  it('neutraliza fórmulas e escapa CSV; inclui BOM UTF-8', () => {
    expect(safeCell('+1 514')).toBe("'+1 514"); expect(safeCell('Marie')).toBe('Marie');
    const csv = toCsv([row]);
    expect(csv.startsWith('\ufeff')).toBe(true);
    expect(csv).toContain(`'=HYPERLINK(""x"")`); expect(csv).toContain('"Tremblay, Jr"');
    expect(csv.split('\r\n')[0]).toContain('Code promo');
  });
  it('colunas: cadastro, contato, CEP, cupom, consentimento e histórico', () => {
    const m = toMatrix([row])[0]!;
    expect(m).toHaveLength(HEADERS.length);
    expect(m.slice(5, 8)).toEqual(['H1A 1A1', 'oui', 'oui']);
    expect(m[12]).toBe('disponible'); expect(m[14]).toBe('2');
  });
});
