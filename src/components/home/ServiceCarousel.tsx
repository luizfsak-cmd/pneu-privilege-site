'use client';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import useEmblaCarousel from 'embla-carousel-react';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { localizedPath } from '@/lib/i18n/paths';
import type { Locale } from '@/types';
import { ZoomImage } from './ZoomImage';
import styles from './ServiceCarousel.module.css';

export interface Slide {
  id: string;
  image?: { src: string; alt: string };
  detailsLabel?: string;
  title: string;
  price: string;
  body: string;
  detailsHref: string;
  calcHref?: string;
}
export interface CarouselLabels { region: string; prev: string; next: string; dots: string; details: string; calc: string; goto: string; slide: string; zoom: string; zoomClose: string }

const fill = (s: string, vars: Record<string, number>) => Object.entries(vars).reduce((a, [k, v]) => a.replace(`{${k}}`, String(v)), s);

const fill2 = (s: string, t: string) => s.replace('{t}', t);

/**
 * Carrossel acessível (Embla): swipe/arrasto, botões, indicadores, setas do teclado, sem autoplay.
 * Os controles têm 44×44 px; os links «Voir tous les services» da página não dependem do carrossel.
 */
export function ServiceCarousel({ locale, slides, labels }: { locale: Locale; slides: Slide[]; labels: CarouselLabels }) {
  const [ref, api] = useEmblaCarousel({ align: 'start', containScroll: 'trimSnaps', skipSnaps: false });
  const [index, setIndex] = useState(0);
  const [snaps, setSnaps] = useState(slides.length);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(true);
  const [announce, setAnnounce] = useState('');
  const [byUser, setByUser] = useState(false);

  const sync = useCallback(() => {
    if (!api) return;
    setIndex(api.selectedScrollSnap());
    setSnaps(api.scrollSnapList().length);
    setCanPrev(api.canScrollPrev());
    setCanNext(api.canScrollNext());
  }, [api]);

  useEffect(() => {
    if (!api) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- synchronisation avec l'API Embla (système externe)
    sync();
    api.on('select', sync).on('reInit', sync);
    return () => { api.off('select', sync).off('reInit', sync); };
  }, [api, sync]);

  // Anuncia só quando o usuário usa botões/teclado/pontos, não a cada arrasto
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- annonce ARIA déclenchée par une action utilisateur
    if (byUser) { setAnnounce(fill(labels.slide, { n: index + 1, total: slides.length })); setByUser(false); }
  }, [index, byUser, labels.slide, slides.length]);

  const go = (fn: () => void) => { setByUser(true); fn(); };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(() => api?.scrollNext()); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); go(() => api?.scrollPrev()); }
    else if (e.key === 'Home') { e.preventDefault(); go(() => api?.scrollTo(0)); }
    else if (e.key === 'End') { e.preventDefault(); go(() => api?.scrollTo(snaps - 1)); }
  };
  const scrollable = canPrev || canNext;

  return (
    <div className={styles.wrap} role="region" aria-roledescription="carousel" aria-label={labels.region}>
      <div className={styles.viewport} ref={ref} tabIndex={0} onKeyDown={onKey} aria-label={labels.region}>
        <ul className={styles.track}>
          {slides.map((s, i) => (
            <li key={s.id} className={styles.slide} role="group" aria-roledescription="slide" aria-label={fill(labels.slide, { n: i + 1, total: slides.length })}>
              <article className={styles.card}>
                {s.image && <ZoomImage src={s.image.src} alt={s.image.alt} zoomLabel={fill2(labels.zoom, s.title)} closeLabel={labels.zoomClose} />}
                <h3>{s.title}</h3>
                <p className={styles.price}>{s.price}</p>
                <p className={styles.body}>{s.body}</p>
                <div className={styles.links}>
                  <Link href={localizedPath(locale, s.detailsHref)}>{s.detailsLabel ?? labels.details}</Link>
                  {s.calcHref && <Link className="btn fill" href={localizedPath(locale, s.calcHref)}>{labels.calc}</Link>}
                </div>
              </article>
            </li>
          ))}
        </ul>
      </div>
      {scrollable && (
        <div className={styles.controls}>
          <button type="button" className={styles.arrow} onClick={() => go(() => api?.scrollPrev())} disabled={!canPrev} aria-label={labels.prev}><ChevronLeft aria-hidden="true" /></button>
          <div className={styles.dots} role="group" aria-label={labels.dots}>
            {Array.from({ length: snaps }).map((_, i) => (
              <button key={i} type="button" className={styles.dot} aria-label={fill(labels.goto, { n: i + 1 })} aria-current={i === index ? 'true' : undefined} onClick={() => go(() => api?.scrollTo(i))} />
            ))}
          </div>
          <button type="button" className={styles.arrow} onClick={() => go(() => api?.scrollNext())} disabled={!canNext} aria-label={labels.next}><ChevronRight aria-hidden="true" /></button>
        </div>
      )}
      <p className="sr-only" role="status" aria-live="polite">{announce}</p>
    </div>
  );
}
