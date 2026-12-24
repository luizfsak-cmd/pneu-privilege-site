'use client';
import { CONSENT_OPEN_EVENT } from '@/lib/analytics/track';

/** Rodapé: reabre as escolhas de medição de audiência (revogar tão fácil quanto consentir). */
export function ConsentLink({ label }: { label: string }) {
  return <button type="button" onClick={() => window.dispatchEvent(new Event(CONSENT_OPEN_EVENT))} style={{ background: 'none', border: 0, padding: 0, color: 'inherit', font: 'inherit', textDecoration: 'underline', cursor: 'pointer' }}>{label}</button>;
}
