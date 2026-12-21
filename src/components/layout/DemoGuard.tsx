'use client';
import { useEffect } from 'react';
import { showToast } from '@/lib/toast';

/**
 * Modo demonstração: enquanto os contatos forem fictícios, nenhum tel:, mailto: ou wa.me é aberto.
 * O resumo continua sendo gerado e pode ser copiado.
 */
export function DemoGuard({ message }: { message: string }) {
  useEffect(() => {
    const sel = 'a[href^="tel:"],a[href^="mailto:"],a[href^="https://wa.me/"]';
    const on = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.(sel);
      if (!a) return;
      e.preventDefault();
      // Les liens d'envoi du calculateur marqués aria-disabled affichent d'abord leur propre message de validation
      if (a.getAttribute('aria-disabled') !== 'true') showToast(message);
    };
    document.addEventListener('click', on, true);
    return () => document.removeEventListener('click', on, true);
  }, [message]);
  return null;
}
