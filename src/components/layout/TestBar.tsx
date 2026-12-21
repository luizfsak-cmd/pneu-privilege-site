import { getUi, site } from '@/lib/content';
import type { Locale } from '@/types';
import styles from './TestBar.module.css';

/** Faixa de site de teste: mantida enquanto os contatos forem fictícios (site.json: testMode). */
export function TestBar({ locale }: { locale: Locale }) {
  if (!site.testMode) return null;
  return <div id="testbar" className={styles.bar}>{getUi(locale)('testBar')}</div>;
}
