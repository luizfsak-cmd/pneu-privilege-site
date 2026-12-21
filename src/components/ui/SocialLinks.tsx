'use client';
import { FacebookIcon, InstagramIcon, TiktokIcon } from './Icons';
import { showToast } from '@/lib/toast';
import styles from './SocialLinks.module.css';

type Network = 'facebook' | 'instagram' | 'tiktok';
const META: Record<Network, { name: string; Icon: typeof FacebookIcon }> = {
  facebook: { name: 'Facebook', Icon: FacebookIcon },
  instagram: { name: 'Instagram', Icon: InstagramIcon },
  tiktok: { name: 'TikTok', Icon: TiktokIcon },
};

/** Sem URL https configurada, o ícone mostra « bientôt » (aviso) em vez de um link morto. */
export function SocialLinks({ urls, label, soonLabel, soonMessage, big = false }: { urls: Record<Network, string>; label: string; soonLabel: string; soonMessage: string; big?: boolean }) {
  return (
    <ul className={`${styles.list} ${big ? styles.big : ''}`} aria-label={label}>
      {(Object.keys(META) as Network[]).map((n) => {
        const { name, Icon } = META[n];
        const url = urls[n];
        const live = /^https:\/\//.test(url);
        return (
          <li key={n}>
            {live ? (
              <a className={styles.a} href={url} target="_blank" rel="noopener noreferrer" aria-label={name}>
                <Icon /><span>{name}</span>
              </a>
            ) : (
              <a className={styles.a} href="#" aria-label={`${name}, ${soonLabel}`} data-soon="1" onClick={(e) => { e.preventDefault(); showToast(soonMessage, 3500); }}>
                <Icon /><span>{name}</span>
              </a>
            )}
          </li>
        );
      })}
    </ul>
  );
}
