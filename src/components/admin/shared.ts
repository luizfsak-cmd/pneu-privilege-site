import type { SupabaseClient } from '@supabase/supabase-js';

export type Sb = SupabaseClient;
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
export const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '';
export const th = { textAlign: 'left' as const, padding: '0.5rem', borderBottom: '1px solid var(--line-strong)' };
export const td = { padding: '0.5rem', borderBottom: '1px solid var(--line)', verticalAlign: 'top' as const };
export const today = () => new Date().toISOString().slice(0, 10);

export function download(name: string, blob: Blob) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/** Excel multi-abas; colunas monetárias viram números reais (formato 0,00). */
export async function downloadXlsx(fileName: string, sheets: { name: string; headers: readonly string[]; rows: string[][]; moneyCols?: number[] }[]) {
  const { default: writeExcelFile } = await import('write-excel-file/browser');
  const data = sheets.map((s) => ({
    sheet: s.name,
    data: [
      s.headers.map((h) => ({ value: h, fontWeight: 'bold' as const })),
      ...s.rows.map((r) => r.map((v, i) => (s.moneyCols?.includes(i) && /^-?\d+(\.\d+)?$/.test(v) ? { value: parseFloat(v), type: Number, format: '#,##0.00' } : { value: v }))),
    ],
  }));
  await writeExcelFile(data as never).toFile(fileName);
}

export const errText = (e: { message?: string } | null) => {
  const m = e?.message ?? '';
  const map: Record<string, string> = {
    issuer_incomplete: 'Renseignez d’abord le nom légal du fournisseur (onglet Réglages).',
    tax_numbers_missing: 'Fournisseur inscrit: renseignez les numéros de TPS et de TVQ (onglet Réglages).',
    overpayment: 'Le paiement dépasse le solde de la facture.', bad_amount: 'Montant invalide.', not_payable: 'Cette facture n’accepte pas de paiement.',
    not_draft: 'Une facture émise ne peut plus être modifiée (annulez-la et refaites-en une).', has_payments: 'Impossible d’annuler: la facture a des paiements.',
    negative_total: 'Le total ne peut pas être négatif.', no_items: 'Ajoutez au moins une ligne.',
  };
  for (const k of Object.keys(map)) if (m.includes(k)) return map[k]!;
  return m ? `Erreur: ${m}` : 'Erreur.';
};
