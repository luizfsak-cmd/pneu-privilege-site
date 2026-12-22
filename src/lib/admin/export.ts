/** Exportação de clientes (CSV com proteção contra injeção de fórmulas e XLSX). Funções puras/testáveis. */
export interface AdminRow {
  created_at: string; first_name: string; last_name: string; email: string; phone: string | null; postal_code: string;
  email_verified_at: string | null; marketing_consent: boolean; consent_at: string | null; unsubscribed_at: string | null;
  referral_code: string | null; coupon_code: string | null; coupon_status: string | null; coupon_redeemed_at: string | null;
  services: number; last_service: string | null;
}

export const HEADERS = ['Date d’inscription', 'Prénom', 'Nom', 'Courriel', 'Téléphone', 'Code postal', 'Courriel confirmé', 'Consentement commercial',
  'Date du consentement', 'Désabonné le', 'Code de recommandation', 'Code promo', 'Statut du code', 'Utilisé le', 'Nb de services', 'Dernier service'] as const;

/** Neutraliza células que o Excel/Sheets interpretariam como fórmula (=, +, -, @, tab, CR). */
export function safeCell(v: unknown): string {
  const s = v === null || v === undefined ? '' : String(v);
  return /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
}

export function toMatrix(rows: AdminRow[]): string[][] {
  const yn = (b: boolean) => (b ? 'oui' : 'non');
  const d = (x: string | null) => (x ? x.slice(0, 10) : '');
  return rows.map((r) => [d(r.created_at), r.first_name, r.last_name, r.email, r.phone ?? '', r.postal_code, yn(!!r.email_verified_at), yn(r.marketing_consent),
    d(r.consent_at), d(r.unsubscribed_at), r.referral_code ?? '', r.coupon_code ?? '',
    r.coupon_status === 'issued' ? 'disponible' : r.coupon_status === 'redeemed' ? 'utilisé' : r.coupon_status ?? '', d(r.coupon_redeemed_at), String(r.services), d(r.last_service)].map(safeCell));
}

export function toCsv(rows: AdminRow[]): string {
  const esc = (c: string) => (/[",\n\r;]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c);
  return '\ufeff' + [[...HEADERS], ...toMatrix(rows)].map((r) => r.map(esc).join(',')).join('\r\n') + '\r\n';
}
