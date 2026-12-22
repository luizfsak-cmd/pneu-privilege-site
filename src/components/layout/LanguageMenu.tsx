'use client';
import { Check, Globe } from 'lucide-react';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { switchLocalePath } from '@/lib/i18n/paths';
import { LOCALES, LOCALE_META, type Locale } from '@/types';
import styles from './LanguageMenu.module.css';

/**
 * Sélecteur de langue compact (globe + code). Motif « disclosure »: bouton + liste de liens réels
 * (un lien par langue, avec lang/hreflang), fermeture par Échap, clic extérieur ou sortie du focus.
 */
export function LanguageMenu({ locale, label }: { locale: Locale; label: string }) {
  const pathname = usePathname() ?? '/';
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); btn.current?.focus(); } };
    const onDown = (e: MouseEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onDown);
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('mousedown', onDown); };
  }, [open]);

  const choose = (to: Locale) => (e: React.MouseEvent) => {
    e.preventDefault();
    try { localStorage.setItem('pp-lang', to); } catch { /* stockage indisponible */ }
    setOpen(false);
    router.push(switchLocalePath(pathname, to) + window.location.search + window.location.hash);
  };

  return (
    <div ref={root} className={styles.root} onBlur={(e) => { if (!root.current?.contains(e.relatedTarget as Node | null)) setOpen(false); }}>
      <button ref={btn} type="button" className={styles.btn} aria-expanded={open} aria-controls="lang-list" aria-label={`${label}: ${LOCALE_META[locale].native}`} onClick={() => setOpen((o) => !o)}>
        <Globe size={20} aria-hidden="true" />
        <span aria-hidden="true">{LOCALE_META[locale].short}</span>
      </button>
      {open && (
        <ul id="lang-list" className={styles.list}>
          {LOCALES.map((l) => (
            <li key={l}>
              <a href={switchLocalePath(pathname, l)} lang={LOCALE_META[l].htmlLang} hrefLang={LOCALE_META[l].hreflang} aria-current={l === locale ? 'true' : undefined} onClick={choose(l)} autoFocus={l === locale}>
                <span>{LOCALE_META[l].native}</span>
                {l === locale && <Check size={16} aria-hidden="true" />}
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
