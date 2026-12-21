import type { ReactNode } from 'react';
import { site } from '@/lib/content';
import type { UiFn } from '@/lib/content';

type Kind = 'tel' | 'wa' | 'mail';
export const contactHref = (kind: Kind) =>
  kind === 'tel' ? `tel:${site.phone.e164}` : kind === 'wa' ? `https://wa.me/${site.whatsapp}` : `mailto:${site.email}`;

/** Link de contato. Em modo demonstração mostra o selo « démo » (o clique é interceptado por DemoGuard). */
export function ContactLink({ kind, ui, className, children }: { kind: Kind; ui: UiFn; className?: string; children: ReactNode }) {
  return (
    <a className={className} href={contactHref(kind)} {...(kind === 'wa' ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
      {children}
      {site.demoMode && <DemoBadge label={ui('demoBadge')} />}
    </a>
  );
}

export function DemoBadge({ label }: { label: string }) {
  return (
    <span className="demo-badge" style={{ display: 'inline-block', marginLeft: 8, padding: '1px 7px', border: '1px solid currentColor', borderRadius: 3, font: '700 0.72rem/1.4 var(--font-body)', fontStyle: 'normal', textTransform: 'none', whiteSpace: 'nowrap', flex: 'none' }}>
      {label}
    </span>
  );
}
