export const DISMISS_DAYS = 7;
export const SHOW_DELAY_MS = 3000;
const DAY = 86_400_000;

export interface VisibilityInput {
  apiConfigured: boolean;
  now: number;
  dismissedAt: number | null;   // última vez que o visitante fechou o modal
  registered: boolean;          // cliente já cadastrado e identificado neste navegador
  shownThisVisit: boolean;      // já exibido nesta visita (sessionStorage)
  pathname: string;
}

/** Páginas onde o modal nunca aparece (confirmação, desinscrição, privacidade, painel). */
export const SUPPRESSED_PAGES = ['verifier', 'desabonnement', 'confidentialite', 'conditions', 'inscription', 'espace', 'admin'];

export function shouldShowPromo(i: VisibilityInput): boolean {
  if (!i.apiConfigured || i.registered || i.shownThisVisit) return false;
  if (i.dismissedAt !== null && Number.isFinite(i.dismissedAt) && i.now - i.dismissedAt < DISMISS_DAYS * DAY) return false;
  const seg = i.pathname.split('/').filter(Boolean).filter((s) => s !== 'fr' && s !== 'en');
  return !seg.some((s) => SUPPRESSED_PAGES.includes(s));
}
