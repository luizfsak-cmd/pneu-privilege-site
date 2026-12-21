import { Gauge, RefreshCw, Wrench, BadgePercent, Truck } from 'lucide-react';
import styles from './ServiceVisual.module.css';

const ICONS = { swap: RefreshCw, mount: Wrench, repair: Gauge, plan: BadgePercent, fleet: Truck } as const;
export type VisualKind = keyof typeof ICONS;

/** Illustration propre à la marque (jante + icône), sans photo ni texte incrusté. */
export function ServiceVisual({ kind }: { kind: VisualKind }) {
  const Icon = ICONS[kind];
  return (
    <div className={styles.v} aria-hidden="true">
      <svg viewBox="0 0 200 120" className={styles.rim} focusable="false">
        <circle cx="100" cy="60" r="52" fill="none" stroke="currentColor" strokeWidth="10" />
        <circle cx="100" cy="60" r="34" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="4 6" />
        <path d="M100 8v22M100 90v22M48 60h22M130 60h22" stroke="currentColor" strokeWidth="2" />
      </svg>
      <Icon className={styles.icon} size={44} strokeWidth={1.75} />
    </div>
  );
}
