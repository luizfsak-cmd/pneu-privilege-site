'use client';

import { useEffect, useRef, useState } from 'react';
import { BASE_PATH } from '@/lib/seo/metadata';
import styles from './Hero.module.css';

type Props = { pauseLabel: string; playLabel: string };

const SRC_DESKTOP = `${BASE_PATH}/video/hero-720.mp4`;
const SRC_MOBILE = `${BASE_PATH}/video/hero-480.mp4`;

/**
 * Vidéo d'arrière-plan du hero (muette, en boucle, playsInline pour iOS).
 * - Le HTML initial n'a pas de source: l'image statique (<picture>) reste le fallback et le LCP.
 * - La source n'est choisie qu'après le montage (petit fichier sur mobile) et jamais si l'utilisateur
 *   préfère un mouvement réduit ou active l'économie de données.
 * - Si le navigateur refuse la lecture automatique, l'image statique reste visible.
 * - Pause automatique hors écran; bouton pause/lecture (WCAG 2.2.2).
 */
export function HeroVideo({ pauseLabel, playLabel }: Props) {
  const ref = useRef<HTMLVideoElement>(null);
  const [src, setSrc] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const userPausedRef = useRef(false);

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (reduce || conn?.saveData) return;
    const small = window.matchMedia('(max-width: 640px)').matches;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- choix de la source selon l'écran, après le montage
    setSrc(small ? SRC_MOBILE : SRC_DESKTOP);
  }, []);

  useEffect(() => {
    const v = ref.current;
    if (!v || !src) return;
    v.muted = true; // iOS/Safari: la propriété doit être posée avant play()
    v.defaultMuted = true;
    const tryPlay = () => { void v.play().catch(() => { /* lecture refusée: l'image statique reste affichée */ }); };
    tryPlay();
    const io = new IntersectionObserver(([e]) => {
      if (!e) return;
      if (e.isIntersecting) { if (!userPausedRef.current) tryPlay(); } else v.pause();
    }, { threshold: 0.05 });
    io.observe(v);
    return () => io.disconnect();
  }, [src]);

  function toggle() {
    const v = ref.current;
    if (!v) return;
    if (v.paused) { userPausedRef.current = false; setUserPaused(false); void v.play().catch(() => undefined); }
    else { userPausedRef.current = true; setUserPaused(true); v.pause(); }
  }

  return (
    <>
      <video
        ref={ref}
        className={`${styles.video} ${playing ? styles.videoOn : ''}`}
        src={src ?? undefined}
        muted
        loop
        playsInline
        autoPlay
        preload="auto"
        disablePictureInPicture
        disableRemotePlayback
        aria-hidden="true"
        tabIndex={-1}
        onPlaying={() => setPlaying(true)}
        onError={() => setPlaying(false)}
      />
      {src && playing && (
        <button type="button" className={styles.videoBtn} onClick={toggle} aria-label={userPaused ? playLabel : pauseLabel} aria-pressed={userPaused}>
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="currentColor">
            {userPaused ? <path d="M8 5v14l11-7z" /> : <path d="M7 5h4v14H7zM13 5h4v14h-4z" />}
          </svg>
        </button>
      )}
    </>
  );
}
