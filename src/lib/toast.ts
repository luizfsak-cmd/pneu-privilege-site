/** Aviso discreto (role=status). Disparado por qualquer componente cliente. */
export const TOAST_EVENT = 'pp-toast';
export function showToast(message: string, ms = 5000) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(TOAST_EVENT, { detail: { message, ms } }));
}
