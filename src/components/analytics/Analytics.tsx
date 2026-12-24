'use client';
import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { CONSENT_EVENT, CONSENT_OPEN_EVENT, readConsent, track, writeConsent, type ConsentState } from '@/lib/analytics/track';
import styles from './Analytics.module.css';

interface Props { id: string; locale: string; privacyHref: string; ui: Record<string, string>; siteMode: string; linkerDomains: string[] }

/** Retira os cookies do GA (_ga, _ga_*) do domínio atual quando a pessoa recusa ou revoga. */
function clearGaCookies() {
  for (const c of document.cookie.split(';')) {
    const n = c.split('=')[0]!.trim();
    if (n === '_ga' || n.startsWith('_ga_') || n === '_gid') document.cookie = `${n}=; Max-Age=0; path=/; SameSite=Lax`;
  }
}

function loadGa(id: string, locale: string, siteMode: string, linkerDomains: string[]) {
  if (window.__ppGaReady) return;
  window.dataLayer = window.dataLayer ?? [];
  window.gtag = function gtag(...a: unknown[]) { (window.dataLayer as unknown[]).push(a); };
  window.gtag('consent', 'default', { analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
  window.gtag('js', new Date());
  window.gtag('consent', 'update', { analytics_storage: 'granted' });          // só chega aqui após consentimento explícito
  window.gtag('set', 'user_properties', { site_language: locale, site_mode: siteMode });
  window.gtag('set', { page_location: window.location.origin + window.location.pathname });   // sem query string nem hash (podem conter códigos ou tokens)
  window.gtag('config', id, { send_page_view: false, anonymize_ip: true, allow_google_signals: false, allow_ad_personalization_signals: false, cookie_flags: 'SameSite=Lax;Secure', page_location: window.location.origin + window.location.pathname, ...(linkerDomains.length ? { linker: { domains: linkerDomains } } : {}) });
  const s = document.createElement('script');
  s.async = true; s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;
  document.head.appendChild(s);
  window.__ppGaReady = true;
}

/** Eventos de interface sem dados pessoais: lidos pelo destino do clique, sem alterar os componentes existentes. */
function onClick(e: MouseEvent) {
  if (!(e.target instanceof Element)) return;
  const a = e.target.closest('a, button');
  if (!a || a.getAttribute('aria-disabled') === 'true') return;
  const where = a.closest('header') ? 'header' : a.closest('footer') ? 'footer' : 'content';
  if (a.matches('[hreflang]')) { track('language_select', { language: a.getAttribute('lang') ?? '' }); return; }
  // Links externos e botões do formulário: se um handler cancelou o clique (formulário inválido, modo demo), não conta.
  const blocked = e.defaultPrevented;
  if (a.id === 'r-wa' || a.id === 'r-mail') {
    if (blocked) return;
    track('generate_lead', { method: a.id === 'r-wa' ? 'whatsapp' : 'email' }); return; }
  const href = a.getAttribute('href') ?? '';
  const path = window.location.pathname;
  const external = /^(tel:|mailto:|https:\/\/wa\.me\/)/.test(href);
  if (external) {
    if (blocked) return;
    const method = href.startsWith('tel:') ? 'phone' : href.startsWith('mailto:') ? 'email' : 'whatsapp';
    if (a.closest('form') && /\/inscription\/?$/.test(path)) track('sign_up', { method: `signup_form_${method}` });
    else if (a.closest('form') && /\/club\/?$/.test(path)) track('sign_up', { method: `club_form_${method}` });
    else track('contact_click', { method, location: where });
    return;
  }
  if (!href.startsWith('/') && !href.startsWith(window.location.origin)) return;
  const url = new URL(href, window.location.origin);
  const svc = url.searchParams.get('service');
  if (svc && /\/calculateur\/?$/.test(url.pathname)) { track('select_item', { item_id: svc, location: where }); return; }
  if (/\/calculateur\/?$/.test(url.pathname)) track(url.hash === '#request' ? 'booking_cta_click' : 'calculate_click', { location: where });
}

export function Analytics({ id, locale, privacyHref, ui, siteMode, linkerDomains }: Props) {
  const pathname = usePathname();
  const [consent, setConsent] = useState<ConsentState>(null);
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);
  const [custom, setCustom] = useState(false);
  const [stats, setStats] = useState(false);

  useEffect(() => {
    setConsent(readConsent()); setReady(true);                                  // eslint-disable-line react-hooks/set-state-in-effect -- lectura única de localStorage
    const onChange = () => { setConsent(readConsent()); setOpen(false); };
    const onOpen = () => { setCustom(false); setStats(readConsent() === 'granted'); setOpen(true); };
    window.addEventListener(CONSENT_EVENT, onChange);
    window.addEventListener(CONSENT_OPEN_EVENT, onOpen);
    document.addEventListener('click', onClick);
    return () => { window.removeEventListener(CONSENT_EVENT, onChange); window.removeEventListener(CONSENT_OPEN_EVENT, onOpen); document.removeEventListener('click', onClick); };
  }, []);

  useEffect(() => {
    if (consent === 'granted') loadGa(id, locale, siteMode, linkerDomains);
    if (consent === 'denied') { clearGaCookies(); window.gtag?.('consent', 'update', { analytics_storage: 'denied' }); window.__ppGaReady = false; }
  }, [consent, id, locale, siteMode, linkerDomains]);

  // page_view manual (navegação client-side da exportação estática); sem query string nem hash (podem conter códigos).
  useEffect(() => {
    if (consent !== 'granted') return;
    window.gtag?.('set', { page_location: window.location.origin + pathname });
    track('page_view', { page_path: pathname, page_location: window.location.origin + pathname, page_title: document.title, language: locale });
  }, [consent, pathname, locale]);

  const decide = useCallback((a: 'granted' | 'denied') => writeConsent(a), []);
  if (!ready || (consent !== null && !open)) return null;
  return (
    <div className={styles.banner} role="dialog" aria-modal="false" aria-labelledby="consent-t" aria-describedby="consent-d">
      <p id="consent-t" className={styles.title}>{ui['consent.title']}</p>
      <p id="consent-d" className={styles.text}>{ui['consent.text']} <a href={privacyHref}>{ui['consent.more']}</a></p>
      {custom && (
        <div className={styles.custom}>
          <label className={styles.opt}><input type="checkbox" checked disabled /><span><b>{ui['consent.necessary']}</b><br />{ui['consent.necessary.d']}</span></label>
          <label className={styles.opt}><input type="checkbox" checked={stats} onChange={(e) => setStats(e.target.checked)} /><span><b>{ui['consent.analytics']}</b><br />{ui['consent.analytics.d']}</span></label>
        </div>
      )}
      <div className={styles.actions}>
        <button type="button" className="btn line" onClick={() => decide('denied')}>{ui['consent.refuse']}</button>
        {custom
          ? <button type="button" className="btn line" onClick={() => decide(stats ? 'granted' : 'denied')}>{ui['consent.save']}</button>
          : <button type="button" className="btn line" aria-expanded={custom} onClick={() => setCustom(true)}>{ui['consent.customize']}</button>}
        <button type="button" className="btn line" onClick={() => decide('granted')}>{ui['consent.accept']}</button>
      </div>
    </div>
  );
}
