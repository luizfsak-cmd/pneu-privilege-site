import type { Locale } from '@/types';
import { Breadcrumbs } from './Breadcrumbs';
import styles from './PageHeader.module.css';

export function PageHeader({ locale, title, lead, crumb }: { locale: Locale; title: string; lead?: string; crumb?: string }) {
  return (
    <div className={styles.head}>
      <div className="container">
        <Breadcrumbs locale={locale} current={crumb ?? title} />
        <h1 className={styles.h1}>{title}</h1>
        {lead && <p className={styles.lead}>{lead}</p>}
      </div>
    </div>
  );
}
