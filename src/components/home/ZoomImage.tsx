'use client';
import { X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import styles from './ZoomImage.module.css';

/** Arte oficial quadrada (1:1), sem corte (object-fit: contain), ampliável em modal (<dialog>). */
export function ZoomImage({ src, alt, zoomLabel, closeLabel }: { src: string; alt: string; zoomLabel: string; closeLabel: string }) {
  const dlg = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const d = dlg.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <>
      <button ref={opener} type="button" className={styles.thumb} aria-label={zoomLabel} onClick={() => setOpen(true)}>
        {/* eslint-disable-next-line @next/next/no-img-element -- export estático (GitHub Pages) */}
        <img src={src} alt={alt} width={800} height={800} loading="lazy" decoding="async" />
      </button>
      <dialog ref={dlg} className={styles.dialog} aria-label={alt} onClose={() => { setOpen(false); opener.current?.focus(); }} onClick={(e) => { if (e.target === dlg.current) setOpen(false); }}>
        {open && (
          <div className={styles.inner}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt={alt} width={800} height={800} />
            <button type="button" className={styles.close} aria-label={closeLabel} onClick={() => setOpen(false)}><X aria-hidden="true" /></button>
          </div>
        )}
      </dialog>
    </>
  );
}
