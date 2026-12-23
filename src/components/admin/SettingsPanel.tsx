'use client';
import { useCallback, useEffect, useState } from 'react';
import type { IssuerSettings } from '@/lib/invoicing/types';
import { errText, type Sb } from './shared';

const EMPTY: IssuerSettings = { legal_name: '', trade_name: 'Pneu Privilège', address: '', phone: '', email: '', neq: '', gst_number: '', qst_number: '', tax_registered: false, gst_rate_milli: 5000, qst_rate_milli: 9975, footer_note: 'Merci de votre confiance !' };

/** Réglages du fournisseur qui émet les factures et du régime TPS/TVQ. */
export function SettingsPanel({ sb, onChange }: { sb: Sb; onChange?: (s: IssuerSettings) => void }) {
  const [s, setS] = useState<IssuerSettings>(EMPTY);
  const [msg, setMsg] = useState('');
  const load = useCallback(async () => {
    const { data } = await sb.from('invoice_settings').select('*').maybeSingle();
    if (data) { setS({ ...EMPTY, ...(data as IssuerSettings) }); onChange?.(data as IssuerSettings); }
  }, [sb, onChange]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- carga inicial
  useEffect(() => { void load(); }, [load]);
  const set = <K extends keyof IssuerSettings>(k: K, v: IssuerSettings[K]) => setS((x) => ({ ...x, [k]: v }));
  async function save(e: React.FormEvent) {
    e.preventDefault();
    const { error } = await sb.rpc('admin_save_settings', { p: s });
    setMsg(error ? errText(error) : 'Réglages enregistrés. Ils s’appliquent aux prochaines factures; les factures déjà émises ne changent pas.');
    if (!error) { await load(); }
  }
  const txt = (k: keyof IssuerSettings, label: string, extra: object = {}) => (
    <label className="f">{label}<input value={String(s[k])} onChange={(e) => set(k, e.target.value as never)} {...extra} /></label>
  );
  return (
    <form onSubmit={save} style={{ display: 'grid', gap: '0.75rem', maxWidth: '44rem' }}>
      <h2 style={{ fontSize: 'var(--fs-2)' }}>Fournisseur (émetteur des factures)</h2>
      <p className="fineprint">Le fournisseur doit être la personne qui rend réellement le service et en est responsable (nom légal ou nom d’entreprise enregistré). Ces informations apparaissent sur chaque facture.</p>
      <div className="two">{txt('legal_name', 'Nom légal *', { required: true })}{txt('trade_name', 'Nom commercial')}</div>
      {txt('address', 'Adresse')}
      <div className="two">{txt('phone', 'Téléphone')}{txt('email', 'Courriel', { type: 'email' })}</div>
      {txt('neq', 'NEQ (facultatif)')}
      <label className="chk"><input type="checkbox" checked={s.tax_registered} onChange={(e) => set('tax_registered', e.target.checked)} /><span>Inscrit aux fichiers de la TPS et de la TVQ (les taxes sont calculées et ajoutées automatiquement)</span></label>
      {s.tax_registered && (
        <>
          <div className="two">{txt('gst_number', 'N° de TPS *')}{txt('qst_number', 'N° de TVQ *')}</div>
          <div className="two">
            <label className="f">Taux TPS (%)<input inputMode="decimal" value={String(s.gst_rate_milli / 1000).replace('.', ',')} onChange={(e) => set('gst_rate_milli', Math.round(parseFloat(e.target.value.replace(',', '.') || '0') * 1000))} /></label>
            <label className="f">Taux TVQ (%)<input inputMode="decimal" value={String(s.qst_rate_milli / 1000).replace('.', ',')} onChange={(e) => set('qst_rate_milli', Math.round(parseFloat(e.target.value.replace(',', '.') || '0') * 1000))} /></label>
          </div>
        </>
      )}
      {!s.tax_registered && <p className="fineprint">Petit fournisseur non inscrit: les factures indiquent « TPS / TVQ : non perçue ». Vérifiez auprès de Revenu Québec si votre seuil de 30 000 $ est dépassé.</p>}
      {txt('footer_note', 'Mot de la fin sur la facture')}
      <button className="btn fill" type="submit" style={{ justifySelf: 'start' }}>Enregistrer</button>
      <p role="status" aria-live="polite">{msg}</p>
    </form>
  );
}
