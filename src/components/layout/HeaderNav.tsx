'use client';
import { Menu, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { localizedPath, pageFromPathname, switchLocalePath } from '@/lib/i18n/paths';
import type { Locale } from '@/types';
import styles from './HeaderNav.module.css';

interface Item { href: string; label: string; main: boolean }
interface Labels { main: string; mobile: string; open: string; close: string; menu: string; lang: string; fr: string; en: string }

export function HeaderNav({ locale, items, cta, labels }: { locale: Locale; items: Item[]; cta: { href: string; label: string }; labels: Labels }) {
  const pathname = usePathname() ?? '/';
  const router = useRouter();
  const current = pageFromPathname(pathname);
  const [open, setOpen] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);
  const drawer = useRef<HTMLDivElement>(null);
  const isCurrent = (href: string) => href.replace(/^\//, '') === current;

  const close = useCallback((restore = true) => { setOpen(false); if (restore) btn.current?.focus(); }, []);

  // fecha ao navegar
  // eslint-disable-next-line react-hooks/set-state-in-effect -- ferme le tiroir après navigation
  useEffect(() => { setOpen(false); }, [pathname]);

  // Escape, focus trap, bloqueio de rolagem, foco inicial
  useEffect(() => {
    if (!open) return;
    const root = drawer.current;
    document.documentElement.style.overflow = 'hidden';
    const focusables = () => Array.from(root?.querySelectorAll<HTMLElement>('a[href],button:not([disabled])') ?? []);
    focusables()[0]?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); close(); return; }
      if (e.key !== 'Tab') return;
      const f = focusables();
      if (!f.length) return;
      const first = f[0]!;
      const last = f[f.length - 1]!;
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    const onResize = () => { if (window.innerWidth >= 1024) setOpen(false); };
    document.addEventListener('keydown', onKey);
    window.addEventListener('resize', onResize);
    return () => { document.documentElement.style.overflow = ''; document.removeEventListener('keydown', onKey); window.removeEventListener('resize', onResize); };
  }, [open, close]);

  const switchTo = (to: Locale) => (e: React.MouseEvent) => {
    e.preventDefault();
    try { localStorage.setItem('pp-lang', to); } catch { /* stockage indisponible */ }
    router.push(switchLocalePath(pathname, to) + window.location.search + window.location.hash);
  };

  const Lang = (
    <div className={styles.lang} role="group" aria-label={labels.lang}>
      {(['fr', 'en'] as Locale[]).map((l) => (
        <a key={l} href={switchLocalePath(pathname, l)} lang={l} hrefLang={l} aria-label={l === 'fr' ? labels.fr : labels.en} aria-current={l === locale ? 'true' : undefined} onClick={switchTo(l)} className={l === locale ? styles.on : undefined}>
          {l.toUpperCase()}
        </a>
      ))}
    </div>
  );

  return (
    <>
      <nav className={styles.main} aria-label={labels.main}>
        {items.filter((i) => i.main).map((i) => (
          <Link key={i.href} href={localizedPath(locale, i.href)} aria-current={isCurrent(i.href) ? 'page' : undefined}>{i.label}</Link>
        ))}
      </nav>
      <div className={styles.right}>
        {Lang}
        <Link className={`btn fill ${styles.cta}`} href={localizedPath(locale, cta.href)}>{cta.label}</Link>
        <button ref={btn} type="button" className={styles.burger} aria-expanded={open} aria-controls="mobile-menu" aria-label={open ? labels.close : labels.open} onClick={() => (open ? close() : setOpen(true))}>
          <Menu aria-hidden="true" size={26} />
        </button>
      </div>

      <div className={styles.overlay} data-open={open} onClick={() => close()} aria-hidden="true" />
      <div id="mobile-menu" ref={drawer} className={styles.drawer} data-open={open} role="dialog" aria-modal="true" aria-label={labels.mobile} inert={!open}>
        <div className={styles.dhead}>
          <span className={styles.dtitle}>{labels.menu}</span>
          <button type="button" className={styles.burger} aria-label={labels.close} onClick={() => close()}><X aria-hidden="true" size={26} /></button>
        </div>
        <nav aria-label={labels.mobile}>
          <ul>
            <li><Link href={localizedPath(locale, '/')} aria-current={current === '' ? 'page' : undefined}>{locale === 'fr' ? 'Accueil' : 'Home'}</Link></li>
            {items.map((i) => (
              <li key={i.href}><Link href={localizedPath(locale, i.href)} aria-current={isCurrent(i.href) ? 'page' : undefined}>{i.label}</Link></li>
            ))}
          </ul>
        </nav>
        <Link className="btn fill" href={localizedPath(locale, cta.href)}>{cta.label}</Link>
      </div>
    </>
  );
}
