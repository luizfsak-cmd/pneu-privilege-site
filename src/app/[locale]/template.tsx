import styles from './template.module.css';

/**
 * Le template est recréé à chaque navigation: il joue une courte transition d'entrée (fondu + léger glissement)
 * et une fine barre de progression en haut de l'écran. L'en-tête et le pied de page (layout) restent en place.
 * Désactivé avec prefers-reduced-motion.
 */
export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <>
      <div className={styles.bar} aria-hidden="true" />
      <div className={styles.page}>{children}</div>
    </>
  );
}
