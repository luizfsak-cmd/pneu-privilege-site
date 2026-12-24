'use client';

import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import logo from '@/assets/logo.webp';
import { localizedPath } from '@/lib/i18n/paths';
import { promoCall } from '@/lib/promo/api';
import { PROMO_API_URL, STORAGE } from '@/lib/promo/config';
import { SHOW_DELAY_MS, shouldShowPromo } from '@/lib/promo/visibility';
import type { Locale } from '@/types';
import { track } from '@/lib/analytics/track';
import styles from './PromoModal.module.css';

type Step = 'intro' | 'form' | 'sent';
const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])';

function safeGet(store: Storage | undefined, key: string): string | null { try { return store?.getItem(key) ?? null; } catch { return null; } }
function safeSet(store: Storage | undefined, key: string, v: string) { try { store?.setItem(key, v); } catch { /* navigation privée */ } }

/**
 * Modal promotionnel (rabais de 10 % pour nouveaux clients), affiché ~3 s après l'arrivée.
 * Désactivé tant que l'URL de la fonction `promo` n'est pas configurée: aucune collecte sans backend.
 * Fermeture facile (bouton, Échap, clic hors fenêtre): réaffichage seulement après 7 jours.
 */
export function PromoModal({ locale, ui }: { locale: Locale; ui: Record<string, string> }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<Step>('intro');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [bad, setBad] = useState<string[]>([]);
  const panel = useRef<HTMLDivElement>(null);
  const opener = useRef<Element | null>(null);
  const t = ui;

  useEffect(() => {
    const id = window.setTimeout(() => {
      const dismissed = Number(safeGet(window.localStorage, STORAGE.dismissed));
      if (!shouldShowPromo({
        apiConfigured: !!PROMO_API_URL, now: Date.now(), dismissedAt: dismissed > 0 ? dismissed : null,
        registered: safeGet(window.localStorage, STORAGE.registered) === '1',
        shownThisVisit: safeGet(window.sessionStorage, STORAGE.shownVisit) === '1', pathname,
      })) return;
      safeSet(window.sessionStorage, STORAGE.shownVisit, '1');
      opener.current = document.activeElement;
      setOpen(true);
    }, SHOW_DELAY_MS);
    return () => window.clearTimeout(id);
  }, [pathname]);

  const close = useCallback(() => {
    safeSet(window.localStorage, STORAGE.dismissed, String(Date.now()));
    setOpen(false);
    (opener.current as HTMLElement | null)?.focus?.();
  }, []);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const first = panel.current?.querySelector<HTMLElement>('[data-autofocus]');
    first?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); close(); return; }
      if (e.key !== 'Tab' || !panel.current) return;
      const items = [...panel.current.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.offsetParent !== null);
      if (!items.length) return;
      const a = items[0]!; const z = items[items.length - 1]!;
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [open, step, close]);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const g = (k: string) => String(f.get(k) ?? '');
    setError(''); setBad([]);
    if (f.get('privacy') !== 'on') { setError(t['promo.err.privacy']!); setBad(['privacy']); return; }
    setBusy(true);
    const r = await promoCall<{ status: string }>({
      action: 'signup', locale, firstName: g('firstName'), lastName: g('lastName'), email: g('email'), phone: g('phone'),
      postalCode: g('postalCode'), referralCode: g('referralCode'), website: g('website'),
      privacyAccepted: true, marketingConsent: f.get('marketing') === 'on',
    });
    setBusy(false);
    if (r.ok) { safeSet(window.localStorage, STORAGE.dismissed, String(Date.now())); track('sign_up', { method: 'promo_modal' }); setStep('sent'); return; }
    if (r.status === 422) { setBad(r.fields ?? []); setError(t['promo.err.fields']!); return; }
    setError(r.status === 429 ? t['promo.err.rate']! : t['promo.err.network']!);
  }

  if (!open) return null;
  const inv = (k: string) => (bad.includes(k) ? { 'aria-invalid': true as const } : {});
  const privacyHref = localizedPath(locale, '/confidentialite');

  return (
    <div className={styles.backdrop} onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}>
      <div ref={panel} className={styles.panel} role="dialog" aria-modal="true" aria-labelledby="promo-title">
        <button type="button" className={styles.close} onClick={close} aria-label={t['promo.close']}>
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
        <div className={styles.body}>
          {step !== 'sent' && (
            <div className={styles.brand}>
              <Image src={logo} alt="Pneu Privilège" width={56} height={56} className={styles.logo} />
              <div className={styles.rabais} aria-hidden="true">10 %</div>
            </div>
          )}

          {step === 'intro' && (
            <>
              <h2 id="promo-title" className={styles.title}>{t['promo.title']}</h2>
              <p className={styles.lead}>{t['promo.text']}</p>
              <p className={styles.sub}>{t['promo.sub']}</p>
              <div className={styles.actions}>
                <button type="button" className="btn fill" data-autofocus onClick={() => setStep('form')}>{t['promo.cta']}</button>
                <button type="button" className={styles.later} onClick={close}>{t['promo.later']}</button>
              </div>
            </>
          )}

          {step === 'form' && (
            <>
              <h2 id="promo-title" className={styles.title}>{t['promo.title']}</h2>
              <p className={styles.sub}>{t['promo.text']}</p>
              <form className={styles.form} onSubmit={submit} noValidate>
                <div className={styles.row2}>
                  <label className="f">{t['promo.f.first']}<input name="firstName" required maxLength={80} autoComplete="given-name" data-autofocus {...inv('firstName')} /></label>
                  <label className="f">{t['promo.f.last']}<input name="lastName" required maxLength={80} autoComplete="family-name" {...inv('lastName')} /></label>
                </div>
                <label className="f">{t['promo.f.email']}<input name="email" type="email" required maxLength={254} autoComplete="email" inputMode="email" {...inv('email')} /></label>
                <div className={styles.row2}>
                  <label className="f">{t['promo.f.phone']}<input name="phone" type="tel" maxLength={30} autoComplete="tel" {...inv('phone')} /></label>
                  <label className="f">{t['promo.f.postal']}<input name="postalCode" required maxLength={7} autoComplete="postal-code" autoCapitalize="characters" placeholder="H1A 1A1" {...inv('postalCode')} /></label>
                </div>
                <label className="f">{t['promo.f.ref']}<input name="referralCode" maxLength={11} autoCapitalize="characters" autoComplete="off" defaultValue={typeof window !== 'undefined' ? (new URLSearchParams(window.location.search).get('ref') ?? '').toUpperCase().slice(0, 11) : ''} /></label>
                <div className={styles.hp} aria-hidden="true"><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
                <label className={styles.check}><input type="checkbox" name="privacy" {...inv('privacy')} /><span>{t['promo.privacy.pre']}<a href={privacyHref} target="_blank" rel="noopener">{t['promo.privacy.link']}</a>{t['promo.privacy.post']}</span></label>
                <label className={styles.check}><input type="checkbox" name="marketing" /><span>{t['promo.consent']}</span></label>
                <p className={styles.error} role="alert">{error}</p>
                <button type="submit" className="btn fill" disabled={busy}>{busy ? t['promo.sending'] : t['promo.submit']}</button>
              </form>
            </>
          )}

          {step === 'sent' && (
            <div className={styles.sent}>
              <h2 id="promo-title" className={styles.title}>{t['promo.sent.title']}</h2>
              <p className={styles.lead}>{t['promo.sent.text']}</p>
              <button type="button" className="btn fill" data-autofocus onClick={close}>{t['promo.sent.close']}</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
