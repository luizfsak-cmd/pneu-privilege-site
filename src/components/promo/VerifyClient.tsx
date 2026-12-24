'use client';

import { useEffect, useState } from 'react';
import { track } from '@/lib/analytics/track';
import { localizedPath } from '@/lib/i18n/paths';
import { promoCall } from '@/lib/promo/api';
import { STORAGE } from '@/lib/promo/config';
import type { Locale } from '@/types';

type State =
  | { s: 'loading' } | { s: 'invalid' } | { s: 'expired' } | { s: 'error' }
  | { s: 'ok'; code: string; used: boolean; referral: string | null };

/** Lit ?token= (page statique), confirme le courriel côté serveur et affiche le code unique. */
export function VerifyClient({ locale, ui }: { locale: Locale; ui: Record<string, string> }) {
  const [st, setSt] = useState<State>({ s: 'loading' });
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const token = new URLSearchParams(window.location.search).get('token') ?? '';
    // Retire le jeton de l'URL (historique, partage involontaire).
    window.history.replaceState(null, '', window.location.pathname);
    let alive = true;
    (async () => {
      const r = await promoCall<{ status: string; code?: string; couponStatus?: string; referralCode?: string }>({ action: 'verify', token });
      if (!alive) return;
      if (!r.ok) return setSt({ s: 'error' });
      if (r.data.status === 'ok' && r.data.code) {
        try { if (window.localStorage.getItem(STORAGE.registered) !== '1') track('coupon_issued', { coupon_type: 'new_customer' }); } catch { /* ignore */ }
        try { window.localStorage.setItem(STORAGE.registered, '1'); } catch { /* ignore */ }
        return setSt({ s: 'ok', code: r.data.code, used: r.data.couponStatus !== 'issued', referral: r.data.referralCode ?? null });
      }
      setSt({ s: r.data.status === 'expired' ? 'expired' : 'invalid' });
    })();
    return () => { alive = false; };
  }, []);

  const code = st.s === 'ok' ? st.code : '';
  return (
    <div role="status" aria-live="polite">
      {st.s === 'loading' && <p>{ui['verify.loading']}</p>}
      {st.s === 'invalid' && <p className="notice">{ui['verify.invalid']}</p>}
      {st.s === 'expired' && <p className="notice">{ui['verify.expired']}</p>}
      {st.s === 'error' && <p className="notice">{ui['verify.error']}</p>}
      {st.s === 'ok' && (
        <>
          <h2>{ui['verify.ok.title']}</h2>
          <p>{ui['verify.ok.text']}</p>
          <p style={{ fontSize: '2rem', fontWeight: 800, letterSpacing: '0.06em', color: 'var(--yellow)', margin: '0.5rem 0 1rem', wordBreak: 'break-all' }}>{st.code}</p>
          {st.used ? <p className="notice">{ui['verify.used']}</p> : (
            <p style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
              <a className="btn fill" href={`${localizedPath(locale, '/calculateur')}?coupon=${encodeURIComponent(code)}`}>{ui['verify.use']}</a>
              <button type="button" className="btn line" onClick={() => { void navigator.clipboard?.writeText(code).then(() => setCopied(true)); }}>{copied ? ui['verify.copied'] : ui['verify.copy']}</button>
            </p>
          )}
          {st.referral && <p style={{ marginTop: '1.5rem' }}>{ui['verify.referral']}<br /><b style={{ color: 'var(--yellow)' }}>{st.referral}</b></p>}
        </>
      )}
    </div>
  );
}
