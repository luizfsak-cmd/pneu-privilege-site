'use client';

import { useEffect, useState } from 'react';
import { promoCall } from '@/lib/promo/api';
import type { Locale } from '@/types';

/** Désabonnement immédiat des messages commerciaux (LCAP). Lien: ?c=<id client>&t=<signature>. */
export function UnsubClient({ ui }: { locale: Locale; ui: Record<string, string> }) {
  const [st, setSt] = useState<'loading' | 'ok' | 'invalid' | 'error'>('loading');
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const customer = q.get('c') ?? ''; const token = q.get('t') ?? '';
    window.history.replaceState(null, '', window.location.pathname);
    let alive = true;
    (async () => {
      const r = await promoCall<{ status: string }>({ action: 'unsubscribe', customer, token });
      if (!alive) return;
      setSt(!r.ok ? 'error' : r.data.status === 'ok' ? 'ok' : 'invalid');
    })();
    return () => { alive = false; };
  }, []);
  return (
    <p role="status" aria-live="polite" className={st === 'ok' || st === 'loading' ? undefined : 'notice'}>
      {st === 'loading' ? ui['unsub.loading'] : ui[`unsub.${st}`]}
    </p>
  );
}
